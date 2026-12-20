from backend_test_support import ns, unittest
class HAAreas(unittest.TestCase):
 def test_only_registry_defines_area(self):
  data={'devices':{'a':{'id':'a','ha_device_id':'ha-a','area':'manuell'},'b':{'id':'b','area':'alt'},'c':{'id':'c','ha_device_id':'missing','area':'alt'}}}
  ns['apply_ha_device_areas'](data,{'devices':[{'id':'ha-a','area':'Küche'}]})
  self.assertEqual(data['devices']['a']['area'],'Küche');self.assertIsNone(data['devices']['b']['area']);self.assertIsNone(data['devices']['c']['area'])
  ns['apply_ha_device_areas'](data,{'devices':[{'id':'ha-a','area':'Büro'}]})
  self.assertEqual(data['devices']['a']['area'],'Büro')

 def test_manual_area_survives_rename_and_follows_linked_device(self):
  device={'id':'m','manual_area_id':'a'}
  data={'devices':{'m':device}}
  registry={'devices':[{'id':'ha','area':'Küche'}],'area_names':{'a':'Flur'}}
  def refresh():
   ns['apply_ha_device_areas'](data,registry)
   return device['area']
  self.assertEqual(refresh(),'Flur')
  registry['area_names']['a']='Gang'
  self.assertEqual(refresh(),'Gang')
  device['ha_device_id']='ha'
  self.assertEqual(refresh(),'Küche')
  device['ha_device_id']=None
  registry['area_names'].clear()
  self.assertIsNone(refresh())
  self.assertEqual(device['manual_area_id'],'a')
