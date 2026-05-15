import os
import re

files = [
    'orders.jsx','AdminUsers.jsx','Adminmenu.jsx','ReturnRequest.jsx',
    'Adminassign-rider.jsx','RiderCashoutCommissions.jsx','UserLogs.jsx',
    'reports.jsx','supplier.jsx','add-product-modal.jsx',
    'Admindashboard.jsx',
]

base_dir = r'c:\Users\Admin\OneDrive\Desktop\add-andrei-bites 2.0 - Copy (2)\andrei-bites-corner\src\admin'

pattern = re.compile(
    r'\s*<li>\s*'
    r'<button className="[^"]*" onClick=\{\(\) => onNavigate\?\.("settings")\} type="button">\s*'
    r'<span class="material-symbols-outlined">settings</span>\s*'
    r'<span class="font-label-sm text-label-sm">Settings</span>\s*'
    r'</button>\s*'
    r'</li>',
    re.DOTALL
)

for filename in files:
    filepath = os.path.join(base_dir, filename)
    if os.path.exists(filepath):
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
        # Simple string replacement for the settings block
        old_block = '''          <li>
            <button className="text-outline-variant/70 py-3 px-4 flex items-center gap-3 rounded w-full hover:bg-white/10 hover:text-white transition-all hover:translate-x-1 duration-200 ease-in-out text-left" onClick={() => onNavigate?.("settings")} type="button">
              <span className="material-symbols-outlined">settings</span>
              <span className="font-label-sm text-label-sm">Settings</span>
            </button>
          </li>'''
        if old_block in content:
            content = content.replace(old_block, '')
            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(content)
            print("REMOVED: " + filename)
        else:
            print("NOT FOUND in: " + filename)
    else:
        print("NOT FOUND: " + filename)

print("DONE")
