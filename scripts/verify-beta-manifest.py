import sys
import xml.etree.ElementTree as ET
root=ET.parse(sys.argv[1]).getroot()
ns='{http://schemas.android.com/apk/res/android}'
assert root.get('package')=='com.sandra33.pawstory.beta.carnet.radius', 'wrong package'
app=root.find('application')
assert app is not None and app.get(ns+'allowBackup')=='false', 'automatic backup unexpectedly enabled'
permissions={x.get(ns+'name') for x in root if x.tag.startswith('uses-permission')}
for p in ('android.permission.ACCESS_BACKGROUND_LOCATION','android.permission.FOREGROUND_SERVICE_LOCATION','android.permission.POST_NOTIFICATIONS','android.permission.SCHEDULE_EXACT_ALARM','android.permission.USE_EXACT_ALARM'):
    assert p not in permissions, 'unexpected permission: '+p
print('Beta package, local backup disabled, no background GPS or scheduled notification permissions verified')
