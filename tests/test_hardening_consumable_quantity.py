from backend_test_support import DirectoryTestCase, ns


class ConsumableWithoutQuantity(DirectoryTestCase):
    async def test_saving_consumable_without_quantity_stores_unknown_stock(self):
        directory = self.obj()
        await ns['execute'](directory, 'save_consumable', {
            'revision': directory.data['revision'],
            'value': {'id': 'salt', 'name': 'Salz', 'unit': 'kg', 'threshold': 1}
        })

        self.assertIsNone(directory.data['settings']['consumables']['salt']['quantity'])
