"""Validate the printable inventory, page flow, Unicode, and read-only endpoint."""
from base64 import b64decode
from datetime import datetime
from io import BytesIO
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch
import unittest

from pypdf import PdfReader

from backend_test_support import DirectoryTestCase, deepcopy, ns
from inventory_pdf import build_inventory_pdf, validate_inventory_pdf

WHEN = datetime(2026, 11, 23, 14, 20)


def item(**changes):
    return {**dict(kind='battery', name='AA Batterie', quantity=4, unit='Stück',
                   devices=['Türsensor - Zimmer Eléa', 'Rauchmelder - Büro']), **changes}


def payload(items=None, **changes):
    return {**dict(items=[item()] if items is None else items, query='', assigned_only=False), **changes}


def read_pdf(value):
    return PdfReader(BytesIO(b64decode(value['data'], validate=True)))


class InventoryPdf(unittest.TestCase):
    def test_unicode_embedded_fonts_decimal_point_and_literal_markup(self):
        data = payload([item(), dict(kind='material', name='Salz <b> & Reiniger', quantity=-1.5,
                                     unit='25 kg Säcke', devices=['Gerät <a href="https://example.com">'])])
        before = deepcopy(data)
        result = build_inventory_pdf(data, WHEN)
        self.assertEqual(result['filename'], 'Verbrauchsmaterial-23.11.26.pdf')
        self.assertEqual(result['content_type'], 'application/pdf')
        reader = read_pdf(result)
        self.assertEqual(len(reader.pages), 1)
        text = reader.pages[0].extract_text()
        for expected in ('Verbrauchsmaterial', '23.11.26 · 14:20', 'Batterien', 'Weitere Verbrauchsmaterialien',
                         'Türsensor - Zimmer Eléa', 'Büro', '-1.5', 'Salz <b> & Reiniger', '25 kg Säcke', 'Seite 1'):
            self.assertIn(expected, text)
        self.assertNotIn('Stück', text, 'Battery quantities do not print a unit in the stock list')
        self.assertNotIn('/Annots', reader.pages[0], 'Payload markup never creates PDF links or annotations')
        self.assertNotIn('/JavaScript', reader.trailer['/Root'])
        fonts = reader.pages[0]['/Resources']['/Font'].get_object().values()
        self.assertTrue(any('/FontFile2' in font.get_object().get('/FontDescriptor', {}) for font in fonts),
                        'The portable document embeds a Unicode TrueType font')
        self.assertEqual(data, before)

    def test_multiple_pages_repeat_only_column_headers_and_number_every_page(self):
        from inventory_pdf import _width
        items = [item()]
        items += [dict(kind='material', name=f'Filter {index:03d}', quantity=index / 2,
                       unit='Stück', devices=['Gerät A', 'Gerät B']) for index in range(90)]
        reader = read_pdf(build_inventory_pdf(payload(items), WHEN))
        self.assertGreater(len(reader.pages), 1)
        combined = '\n'.join(page.extract_text() for page in reader.pages)
        self.assertIn('Filter 000', combined)
        self.assertIn('Filter 089', combined)
        self.assertEqual(combined.count('Batterien · 1'), 1)
        self.assertEqual(combined.count('Weitere Verbrauchsmaterialien · 90'), 1)
        self.assertEqual(combined.count('Verbrauchsmaterial\n'), 1, 'The title appears on the first page only')
        for index, page in enumerate(reader.pages, 1):
            text = page.extract_text()
            for header in ('Bestand', 'Bezeichnung', 'Geräte'):
                self.assertIn(header, text)
            self.assertIn('Seite ' + str(index), text)
            self.assertEqual(text.count('23.11.26 · 14:20'), 1)
            self.assertNotIn('Stand:', text)
            self.assertNotRegex(text, r'\b\d+ Artikel\b')
            self.assertAlmostEqual(float(page.mediabox.width), 841.8898, places=3)
            self.assertAlmostEqual(float(page.mediabox.height), 595.2756, places=3)
            forms = page['/Resources']['/XObject']
            logo = forms['/FormXob.WartungsManagerLogo'].get_object()
            self.assertEqual(logo['/Subtype'], '/Form')
            self.assertEqual(list(logo['/BBox']), [0, 0, 256, 256])
            self.assertIn(b'/FormXob.WartungsManagerLogo Do', page.get_contents().get_data())
            spans, logo_matrices = [], []
            def visit_text(value, cm, tm, font, size):
                if value.strip():
                    spans.append((value.strip(), tm[4], tm[5], size))
            def visit_operand(operator, operands, cm, tm):
                if operator == b'Do' and str(operands[0]) == '/FormXob.WartungsManagerLogo':
                    logo_matrices.append(tuple(cm))
            page.extract_text(visitor_text=visit_text, visitor_operand_before=visit_operand)
            brand, timestamp, number = [next(span for span in spans if span[0] == label)
                                        for label in ('Wartungs-Manager', '23.11.26 · 14:20', 'Seite ' + str(index))]
            self.assertAlmostEqual(timestamp[1] + _width(timestamp[0], timestamp[3]) / 2,
                                   float(page.mediabox.width) / 2, places=2,
                                   msg='The timestamp is centered on the page, not the remaining footer space')
            for span in (brand, timestamp, number):
                self.assertAlmostEqual(span[2], timestamp[2], places=3,
                                       msg='Brand, date/time and page number share one footer baseline')
                self.assertGreater(span[2], 0)
                self.assertLess(span[2], 17 * 72 / 25.4)
            self.assertLess(brand[1] + _width(brand[0], brand[3]), timestamp[1])
            self.assertLess(timestamp[1] + _width(timestamp[0], timestamp[3]), number[1])
            self.assertLessEqual(number[1] + _width(number[0], number[3]), float(page.mediabox.width))
            self.assertEqual(len(logo_matrices), 1)
            a, b, c, d, e, f = logo_matrices[0]
            logo_points = [(a * x + c * y + e, b * x + d * y + f)
                           for x, y in ((0, 0), (0, 256), (256, 0), (256, 256))]
            self.assertGreaterEqual(min(point[0] for point in logo_points), 0)
            self.assertLess(max(point[0] for point in logo_points), brand[1])

    def test_long_device_lists_are_one_line_with_an_exact_remaining_count(self):
        for count in (20, 150):
            with self.subTest(count=count):
                devices = [f'Gerät {index:03d} - Eléa' for index in range(count)]
                reader = read_pdf(build_inventory_pdf(payload([item(devices=devices)]), WHEN))
                self.assertEqual(len(reader.pages), 1)
                text = reader.pages[0].extract_text()
                shown = sum(name in text for name in devices)
                self.assertGreater(shown, 0)
                self.assertLess(shown, count)
                self.assertIn(f'(+{count - shown} Geräte)', text)
                self.assertNotIn('Lange Angaben', text)
        reader = read_pdf(build_inventory_pdf(payload([item(devices=['Ein sehr langer Gerätename ' * 15])]), WHEN))
        self.assertIn('…', reader.pages[0].extract_text())
        self.assertNotIn('(+1 Gerät)', reader.pages[0].extract_text())
        self.assertEqual(len(reader.pages), 1)
        for count in (2, 20, 150):
            devices = ['Ein sehr langer Gerätename ' * 15] + ['Weiteres Gerät'] * (count - 1)
            text = read_pdf(build_inventory_pdf(payload([item(devices=devices)]), WHEN)).pages[0].extract_text()
            suffix = f'(+{count - 1} ' + ('Gerät)' if count == 2 else 'Geräte)')
            self.assertIn(suffix, text)
            self.assertIn('Ein sehr langer Gerätename', text)

    def test_one_line_per_material_one_regular_font_and_uniform_row_spacing(self):
        items = [dict(kind='material', name=f'Artikel {index:03d}', quantity=index + 0.5,
                      unit='Stück', devices=['Gerät A', 'Gerät B']) for index in range(40)]
        reader = read_pdf(build_inventory_pdf(payload(items), WHEN))
        self.assertGreater(len(reader.pages), 1)
        spans = []
        for page_index, page in enumerate(reader.pages):
            page.extract_text(visitor_text=lambda text, cm, tm, font, size, page_index=page_index:
                              spans.append((text.strip(), tm[4], tm[5], font, size, page_index)) if text.strip() else None)
        previous = None
        for index in range(40):
            matching = [span for span in spans if span[0] == f'Artikel {index:03d}']
            self.assertEqual(len(matching), 1)
            _, _, baseline, _, _, page_index = matching[0]
            row = [span for span in spans if span[2] == baseline and span[5] == page_index]
            self.assertEqual(len(row), 3, 'Stock with unit, material name and devices each use one line')
            self.assertEqual(row[0][0], f'{index + 0.5} Stück')
            self.assertTrue(all(span[4] == 8 for span in row))
            self.assertEqual(len({span[3]['/BaseFont'] for span in row}), 1)
            self.assertTrue(str(row[0][3]['/BaseFont']).endswith('BitstreamVeraSans-Roman'))
            if previous is not None and previous[0] == page_index:
                self.assertAlmostEqual(previous[1] - baseline, 14, places=3)
            previous = page_index, baseline
        self.assertTrue(all('Lange Angaben' not in page.extract_text() for page in reader.pages))

    def test_stock_numbers_are_complete_and_long_fields_never_overlap(self):
        from inventory_pdf import _quantity, _width
        values = [99999.12345678, -99999.12345678, 1.2345678901234567, 1e-100, 100000, -100000]
        items = [dict(kind='material', name=f'Material {index}: ' + 'Name' * 100, quantity=value,
                      unit='Lange Einheit ' * 5, devices=['Sehr langes Gerät ' * 25])
                 for index, value in enumerate(values)]
        reader = read_pdf(build_inventory_pdf(payload(items), WHEN))
        spans = []
        reader.pages[0].extract_text(visitor_text=lambda text, cm, tm, font, size:
                                     spans.append((text.strip(), tm[4], tm[5], size)) if text.strip() else None)
        for index, value in enumerate(values):
            name = next(span for span in spans if span[0].startswith(f'Material {index}:'))
            row = sorted((span for span in spans if span[2] == name[2]), key=lambda span: span[1])
            self.assertEqual(len(row), 3)
            self.assertTrue(row[0][0].startswith(_quantity(value)))
            for left, right in zip(row, row[1:]):
                self.assertLessEqual(left[1] + _width(left[0]), right[1])
            self.assertLessEqual(row[-1][1] + _width(row[-1][0]), float(reader.pages[0].mediabox.width) - 12 * 72 / 25.4)
        text = reader.pages[0].extract_text()
        self.assertIn('99999.12345678', text)
        self.assertIn('1.2345678901234567', text)
        self.assertIn('1e-100', text)

    def test_battery_usage_precedes_names_on_one_line_with_an_exact_remaining_count(self):
        names = [f'Synthetischer Sensor {index:02d}' for index in range(1, 21)]
        usage = '20 Geräte benötigen 24 Batterien'
        request = payload([item(devices=names, usage=usage)])
        before = deepcopy(request)
        reader = read_pdf(build_inventory_pdf(request, WHEN))
        self.assertEqual(len(reader.pages), 1)
        text = reader.pages[0].extract_text()
        self.assertIn(usage, text)
        self.assertLess(text.index(usage), text.index(names[0]))
        shown = sum(name in text for name in names)
        self.assertGreater(shown, 0)
        self.assertLess(shown, len(names))
        self.assertIn(f'(+{len(names) - shown} Geräte)', text)
        spans = []
        reader.pages[0].extract_text(visitor_text=lambda value, cm, tm, font, size:
                                     spans.append((value.strip(), tm[4], tm[5], size)) if value.strip() else None)
        name = next(span for span in spans if span[0] == 'AA Batterie')
        row = [span for span in spans if span[2] == name[2]]
        self.assertEqual(len(row), 3, 'The usage and device names share the existing third column and baseline')
        self.assertTrue(row[-1][0].startswith(usage + ' · '))
        self.assertTrue(all(span[3] == 8 for span in row))
        self.assertEqual(request, before)

    def test_usage_preserves_unknown_counts_and_normalizes_multiline_literal_text(self):
        for usage, devices in (
            ('2 Geräte benötigen mindestens 6 Batterien · Anzahl bei 1 Gerät nicht erfasst', ['Sensor A', 'Sensor B']),
            ('2 Geräte · Batterieanzahl nicht erfasst', ['Sensor A', 'Sensor B']),
            ('0 Geräte benötigen 0 Batterien', []),
            ('1 Gerät benötigt\n1 Batterie\t· <b>Hinweis</b>', ['Sensor A']),
        ):
            with self.subTest(usage=usage):
                reader = read_pdf(build_inventory_pdf(payload([item(usage=usage, devices=devices)]), WHEN))
                text = reader.pages[0].extract_text()
                expected = ' '.join(usage.split())
                self.assertIn(expected, text)
                spans = []
                reader.pages[0].extract_text(visitor_text=lambda value, cm, tm, font, size:
                                             spans.append(value.strip()) if value.strip() else None)
                self.assertEqual(sum(value.startswith(expected + ' · ') for value in spans), 1)
                self.assertNotIn('/Annots', reader.pages[0], 'Usage is plain text, including any markup')

    def test_long_usage_and_device_names_never_overflow_or_lose_the_remaining_count(self):
        from inventory_pdf import _width
        for count in (1, 2, 1000):
            with self.subTest(count=count):
                names = [f'Gerät {index:04d} ' + 'Sehr langer Name ' * 20 for index in range(count)]
                reader = read_pdf(build_inventory_pdf(payload([item(usage='X' * 200, devices=names)]), WHEN))
                self.assertEqual(len(reader.pages), 1)
                text = reader.pages[0].extract_text()
                self.assertNotIn('X' * 200, text)
                self.assertIn('…', text)
                if count > 1:
                    self.assertIn(f'(+{count - 1} ' + ('Gerät)' if count == 2 else 'Geräte)'), text)
                spans = []
                reader.pages[0].extract_text(visitor_text=lambda value, cm, tm, font, size:
                                             spans.append((value.strip(), tm[4], tm[5], size)) if value.strip() else None)
                name = next(span for span in spans if span[0] == 'AA Batterie')
                row = sorted((span for span in spans if span[2] == name[2]), key=lambda span: span[1])
                self.assertEqual(len(row), 3)
                for left, right in zip(row, row[1:]):
                    self.assertLessEqual(left[1] + _width(left[0], left[3]), right[1])
                self.assertLessEqual(row[-1][1] + _width(row[-1][0], row[-1][3]),
                                     float(reader.pages[0].mediabox.width) - 12 * 72 / 25.4)

    def test_legacy_payloads_without_usage_and_general_materials_remain_unchanged(self):
        omitted = read_pdf(build_inventory_pdf(payload(), WHEN)).pages[0].extract_text()
        empty = read_pdf(build_inventory_pdf(payload([item(usage='')]), WHEN)).pages[0].extract_text()
        self.assertEqual(omitted, empty)
        material = item(kind='material', name='Reinigungssalz', usage='Kein Batteriebedarf für andere Materialien')
        text = read_pdf(build_inventory_pdf(payload([material]), WHEN)).pages[0].extract_text()
        self.assertIn('Reinigungssalz', text)
        self.assertIn('Türsensor - Zimmer Eléa', text)
        self.assertNotIn(material['usage'], text)

    def test_usage_never_changes_the_device_assignment_filter(self):
        rows = [item(name='Batterie ohne Zuordnung', devices=[], usage='0 Geräte benötigen 0 Batterien'),
                item(name='Batterie mit Zuordnung', devices=['Sensor A'])]
        for mode, present, absent in (('with', rows[1]['name'], rows[0]['name']),
                                     ('without', rows[0]['name'], rows[1]['name'])):
            with self.subTest(mode=mode):
                request = payload(rows, assignment_filter=mode)
                before = deepcopy(request)
                text = read_pdf(build_inventory_pdf(request, WHEN)).pages[0].extract_text()
                self.assertIn(present, text)
                self.assertNotIn(absent, text)
                self.assertEqual(request, before)

    def test_usage_has_an_explicit_text_bound_and_counts_towards_the_document_limit(self):
        self.assertEqual(validate_inventory_pdf(payload([item(usage='x' * 200)]))['items'][0]['usage'], 'x' * 200)
        for usage in ('x' * 201, None, True, 3, [], {}, '\x00', '\ud800'):
            with self.subTest(usage=repr(usage)[:30]), self.assertRaises(ValueError):
                validate_inventory_pdf(payload([item(usage=usage)]))
        request = payload([item(name='N' * 500, unit='u' * 80, devices=['d' * 420])] * 1000)
        validate_inventory_pdf(request)
        request['items'][0] = dict(request['items'][0], usage='x')
        with self.assertRaisesRegex(ValueError, 'zu umfangreich'):
            validate_inventory_pdf(request)

    def test_empty_selection_has_no_removed_subtitles_or_filter_annotations(self):
        result = build_inventory_pdf(dict(items=[], query='Filter & Salz', assigned_only=True), WHEN)
        text = read_pdf(result).pages[0].extract_text()
        self.assertIn('Verbrauchsmaterial', text)
        self.assertIn('23.11.26 · 14:20', text)
        for removed in ('Stand:', '0 Artikel', 'Suche:', 'Filter & Salz',
                        'Material ohne Gerätezuordnung ausgeblendet', 'Lange Angaben'):
            self.assertNotIn(removed, text)
        self.assertIn('Keine Artikel', text)
        self.assertNotIn('Weitere Verbrauchsmaterialien', text)

    def test_assigned_only_filters_both_groups_even_with_unfiltered_payload_without_mutation(self):
        items = [item(name='AA Batterie mit Gerät'),
                 item(name='CR2016 Batterie ohne Gerät', devices=[]),
                 item(kind='material', name='Kaffeefilter mit Gerät', devices=['Kaffeemaschine']),
                 item(kind='material', name='Salz ohne Gerät', devices=[])]
        for assigned_only in (False, True):
            with self.subTest(assigned_only=assigned_only):
                request = payload(items, query='Nicht als Untertitel drucken', assigned_only=assigned_only)
                before = deepcopy(request)
                text = read_pdf(build_inventory_pdf(request, WHEN)).pages[0].extract_text()
                for expected in ('AA Batterie mit Gerät', 'Kaffeefilter mit Gerät', 'Kaffeemaschine'):
                    self.assertIn(expected, text)
                for unassigned in ('CR2016 Batterie ohne Gerät', 'Salz ohne Gerät'):
                    if assigned_only:
                        self.assertNotIn(unassigned, text)
                    else:
                        self.assertIn(unassigned, text)
                count = 1 if assigned_only else 2
                self.assertIn(f'Batterien · {count}', text)
                self.assertIn(f'Weitere Verbrauchsmaterialien · {count}', text)
                self.assertNotIn(request['query'], text)
                self.assertEqual(request, before, 'Exporting a filtered PDF must not change the supplied rows')

    def test_all_with_and_without_assignment_filter_match_both_inventory_groups(self):
        items = [item(name='AA zugeordnet'), item(name='CR2016 ohne Zuordnung', devices=[]),
                 item(kind='material', name='Filter zugeordnet', devices=['Kaffeemaschine']),
                 item(kind='material', name='Salz ohne Zuordnung', devices=[])]
        for mode in ('all', 'with', 'without'):
            with self.subTest(mode=mode):
                request = payload(items, assignment_filter=mode)
                before = deepcopy(request)
                text = read_pdf(build_inventory_pdf(request, WHEN)).pages[0].extract_text()
                for name in ('AA zugeordnet', 'Filter zugeordnet'):
                    self.assertEqual(name in text, mode != 'without')
                for name in ('CR2016 ohne Zuordnung', 'Salz ohne Zuordnung'):
                    self.assertEqual(name in text, mode != 'with')
                self.assertIn('Batterien · ' + ('2' if mode == 'all' else '1'), text)
                self.assertIn('Weitere Verbrauchsmaterialien · ' + ('2' if mode == 'all' else '1'), text)
                self.assertEqual(request, before)
        for mode in ('with', 'without'):
            devices = [] if mode == 'with' else ['Gerät']
            text = read_pdf(build_inventory_pdf(payload([item(devices=devices)], assignment_filter=mode), WHEN)).pages[0].extract_text()
            self.assertIn('Keine Artikel', text)
        # An explicit mode takes precedence over the older boolean API field.
        text = read_pdf(build_inventory_pdf(payload(items, assigned_only=True, assignment_filter='without'), WHEN)).pages[0].extract_text()
        self.assertIn('CR2016 ohne Zuordnung', text)
        self.assertNotIn('AA zugeordnet', text)

    def test_assigned_only_can_leave_an_empty_inventory(self):
        request = payload([item(devices=[]), item(kind='material', name='Salz', devices=[])], assigned_only=True)
        before = deepcopy(request)
        reader = read_pdf(build_inventory_pdf(request, WHEN))
        self.assertEqual(len(reader.pages), 1)
        text = reader.pages[0].extract_text()
        self.assertIn('Keine Artikel', text)
        self.assertNotIn('AA Batterie', text)
        self.assertNotIn('Salz', text)
        self.assertNotIn('Weitere Verbrauchsmaterialien', text)
        self.assertEqual(request, before)

    def test_null_stock_and_unassigned_devices_are_printable(self):
        result = build_inventory_pdf(payload([item(quantity=None, devices=[])]), WHEN)
        text = read_pdf(result).pages[0].extract_text()
        self.assertIn('—', text)
        self.assertNotIn('Keine Gerätezuordnung', text)
        self.assertNotIn('Stück', text)

    def test_invalid_numbers_types_and_bounds_are_rejected(self):
        invalid = [None, [], {}, dict(items='wrong'), dict(items=[{}]), dict(items=[item()] * 1001),
                   dict(items=[], assigned_only='true'), dict(items=[], query='q' * 201), *[dict(items=[], assignment_filter=value) for value in ('', 'unknown', None, False, [], {})]]
        for value in (True, '2', float('nan'), float('inf'), -100001, 100001, 10 ** 1000):
            invalid.append(payload([item(quantity=value)]))
        for changes in ({'kind': 'unknown'}, {'name': ''}, {'name': 'x' * 501}, {'name': '\x00'}, {'name': '\ud800'},
                        {'unit': None}, {'unit': 'x' * 81}, {'devices': 'wrong'}, {'devices': [None]},
                        {'devices': ['']}, {'devices': ['x' * 501]}, {'devices': ['d'] * 1001}):
            invalid.append(payload([item(**changes)]))
        invalid.append(payload([item(devices=['x'] * 1000)] * 11))
        invalid.append(payload([item(devices=['x' * 500] * 1000)] * 3))
        for value in invalid:
            with self.subTest(value=str(value)[:100]):
                with self.assertRaises(ValueError):
                    validate_inventory_pdf(value)


class InventoryPdfEndpoint(DirectoryTestCase):
    async def test_download_uses_executor_and_never_checks_revision_or_commits(self):
        obj = self.obj()
        before = deepcopy(obj.data)
        def forbidden(*args):
            self.fail('A PDF download must not use mutation checks or writes')
        obj.check_revision = forbidden
        obj.commit = forbidden
        executor = AsyncMock(side_effect=lambda function, *args: function(*args))
        obj.hass = SimpleNamespace(async_add_executor_job=executor)
        request = payload()
        with patch.dict(ns, build_inventory_pdf=build_inventory_pdf):
            result = await ns['execute'](obj, 'inventory_pdf', request)
        self.assertTrue(b64decode(result['data']).startswith(b'%PDF-'))
        self.assertEqual(executor.await_args.args[0], build_inventory_pdf)
        self.assertEqual(executor.await_args.args[1], request)
        self.assertEqual(obj.data, before)

    async def test_invalid_export_does_not_change_directory(self):
        obj = self.obj()
        before = deepcopy(obj.data)
        obj.hass = SimpleNamespace(async_add_executor_job=AsyncMock(side_effect=lambda function, *args: function(*args)))
        with patch.dict(ns, build_inventory_pdf=build_inventory_pdf):
            with self.assertRaises(ValueError):
                await ns['execute'](obj, 'inventory_pdf', payload([item(quantity=True)]))
        self.assertEqual(obj.data, before)


class InventoryLanguages(unittest.TestCase):
    def test_localised_headers_counts_and_empty_inventory(self):
        for lang, title, heading, noun, empty in (
            ('en', 'Consumables', 'Batteries', 'devices', 'No items'),
            ('fr', 'Consommables', 'Piles', 'appareils', 'Aucun article'),
        ):
            row = item(name='AAA', devices=['Test ' + str(i) for i in range(100)])
            result = build_inventory_pdf(payload([row], language=lang), WHEN)
            page = read_pdf(result).pages[0].extract_text()
            for expected in (title, heading, noun, 'Page 1'):
                self.assertIn(expected, page)
            self.assertTrue(result['filename'].startswith(title))
            self.assertNotIn('Geräte', page)
            blank = build_inventory_pdf(payload([], language=lang), WHEN)
            self.assertIn(empty, read_pdf(blank).pages[0].extract_text())


class InventoryViews(unittest.TestCase):
    def test_reordered_stock(self):
        pdf = build_inventory_pdf(payload(order=[2, 1, 0]), WHEN)
        page = read_pdf(pdf).pages[0].extract_text()
        self.assertLess(page.index('Geräte'), page.index('Bezeichnung'))
        self.assertLess(page.index('Türsensor'), page.index('AA Batterie'))

    def test_device_groups_dates_final_totals_and_page_breaks(self):
        entry = ['Modell mit langem Namen ' * 2, '2', 'Marke', 'Typ', '02.02.25\n03.02.25', '120.00', '15.00']
        data = dict(view='devices', order=[1, 0, 2, 3, 4, 5, 6],
                    headings=['Gerätemodell', 'Anzahl', 'Hersteller', 'Typ', 'Kaufdatum', 'Kaufpreis', 'Weitere Kosten'],
                    groups=[dict(title='Haushalt', rows=[entry] * 50, subtotal='Zwischensumme CHF 6000.00')],
                    total='Gesamtsumme CHF 6000.00', filters='Filter: Status: Aktiv · Hersteller: Test')
        pdf = build_inventory_pdf(data, WHEN)
        pages = [page.extract_text() for page in read_pdf(pdf).pages]
        self.assertGreater(len(pages), 1)
        self.assertIn('Geräteinventar', pages[0])
        self.assertLess(pages[0].index('Gerätemodell'), pages[0].index('Anzahl'))
        for day in ('02.02.25', '03.02.25'):
            self.assertEqual(''.join(pages).count(day), 50)
        self.assertIn('Zwischensumme CHF 6000.00', pages[-1])
        self.assertIn('Gesamtsumme CHF 6000.00', pages[-1])
        self.assertTrue(pages[-1].strip().endswith(data['filters']))
        self.assertEqual(''.join(pages).count('Filter:'), 1)
        for invalid in (dict(groups=[]), dict(order=[0]*7), dict(headings=['X'])):
            with self.assertRaises(ValueError):
                build_inventory_pdf({**data, **invalid}, WHEN)

    def test_bold_group_heading_preserves_digits_in_name(self):
        data = dict(view='devices', headings=['Title'] * 7, total='Total',
                    groups=[dict(title='Büro 2', subtotal=dict(label='39 Geräte', amounts=['–', '–']), rows=[['Example'] * 7])])
        spans = {}
        def collect(text, cm, tm, font, size):
            if text.strip():
                spans[text.strip()] = (size, str(font['/BaseFont']), tm[5])
        read_pdf(build_inventory_pdf(data, WHEN)).pages[0].extract_text(visitor_text=collect)
        title, count = spans['Büro 2'], spans['39 Geräte']
        self.assertEqual((title[0], count[0]), (11, 8))
        self.assertIn('Bold', title[1])
        self.assertNotIn('Bold', count[1])
        self.assertNotIn('(39)', spans)

    def test_collapsed_group_only_prints_summary(self):
        summary = dict(label='3 Geräte', amounts=['123.45', '67.89'])
        group = dict(title='Büro', collapsed=True, rows=[], subtotal=summary)
        data = dict(view='devices', headings=['Title'] * 7, groups=[group], total=summary)
        text = read_pdf(build_inventory_pdf(data, WHEN)).pages[0].extract_text()
        self.assertIn('Büro', text)
        for value in ('3 Geräte', '123.45', '67.89'):
            self.assertEqual(text.count(value), 2)
        for change in (dict(collapsed=False), dict(rows=[['X'] * 7]), dict(subtotal='')):
            with self.assertRaises(ValueError):
                build_inventory_pdf({**data, 'groups': [{**group, **change}]}, WHEN)

    def test_money_totals_follow_moved_columns(self):
        for order in (list(range(7)), [6, 1, 2, 5, 4, 3, 0]):
            summary = dict(label='Gesamtsumme · 2 Geräte', amounts=['123.45', '67.89'])
            entry = ['2', 'Gerät', 'Marke', 'Typ', '02.02.25', '123.45', '67.89']
            data = dict(view='devices', order=order, headings=['Title'] * 7,
                        groups=[dict(title='Test', rows=[[entry[i] for i in order]],
                                     subtotal=dict(summary, label='Zwischensumme'))], total=summary)
            positions = {}
            def collect(text, cm, tm, font, size):
                if text.strip() in summary['amounts']:
                    from reportlab.pdfbase import pdfmetrics
                    bold = 'Bold' in str(font['/BaseFont'])
                    face = 'WartungVeraBold' if bold else 'WartungVera'
                    edge = tm[4] + pdfmetrics.stringWidth(text.strip(), face, size)
                    positions.setdefault(text.strip(), []).append((edge, bold))
            read_pdf(build_inventory_pdf(data, WHEN)).pages[0].extract_text(visitor_text=collect)
            for amount in summary['amounts']:
                self.assertEqual(len(positions[amount]), 3)
                self.assertEqual([bold for _, bold in positions[amount]], [False, True, True])
                for edge, _ in positions[amount]:
                    self.assertAlmostEqual(edge, positions[amount][0][0], places=2)
            self.assertNotEqual(positions['123.45'], positions['67.89'])
            with self.assertRaises(ValueError):
                build_inventory_pdf({**data, 'total': dict(summary, amounts=['1'])}, WHEN)

    def test_invalid_order(self):
        for order in ([], [1, 1, 2], [True, 0, 2], [0, -1, 2], '012'):
            with self.assertRaises(ValueError):
                build_inventory_pdf(payload(order=order), WHEN)
