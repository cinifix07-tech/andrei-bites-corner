import re, os

# Target files to update (excluding Admindashboard which is the reference)
files = [
    "src/admin/UserLogs.jsx",
    "src/admin/AdminUsers.jsx",
    "src/admin/Adminmenu.jsx",
    "src/admin/ReturnRequest.jsx",
    "src/admin/RiderCashoutCommissions.jsx",
    "src/admin/Adminassign-rider.jsx",
    "src/admin/Admininventory.jsx",
    "src/admin/add-product-modal.jsx",
    "src/admin/orders.jsx",
    "src/admin/supplier.jsx",
    "src/admin/reports.jsx",
]

base = r"C:\Users\Admin\OneDrive\Desktop\add-andrei-bites 2.0 - Copy (2)\andrei-bites-corner"

# For each file, we replace the <header ...> opening tag to use dashboard style.
# We also fix the search input styling inside the header.

for rel in files:
    path = os.path.join(base, rel)
    if not os.path.exists(path):
        print(f"SKIP: {rel}")
        continue
    with open(path, "r", encoding="utf-8") as f:
        content = f.read()

    # Replace header opening tag classes for dark/material style headers
    old_header_patterns = [
        r'<header className="border-b border-outline-variant/10 bg-surface/80 px-6 py-5 backdrop-blur-md xl:px-10">',
        r'<header className="sticky top-0 z-40 flex min-h-20 flex-col gap-4 border-b border-outline-variant/15 bg-surface/80 px-4 py-4 backdrop-blur-md sm:px-6 lg:h-20 lg:flex-row lg:items-center lg:justify-between lg:px-10 lg:py-0">',
        r'<header className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-outline-variant/15 bg-surface-dim px-4 py-3 sm:px-6 lg:h-16 lg:flex-nowrap lg:px-8 lg:py-0">',
        r'<header className="flex min-h-20 flex-col gap-4 border-b border-outline-variant/5 bg-surface px-4 py-4 sm:px-6 lg:h-20 lg:flex-row lg:items-center lg:justify-between lg:px-8 lg:py-0">',
        r'<header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">',
    ]
    new_header = '<header className="flex justify-between items-center w-full px-6 py-3 z-40 bg-[#fdf7ff] border-b border-[#cbc4d2] shrink-0">'

    replaced = False
    for pat in old_header_patterns:
        if pat in content:
            content = content.replace(pat, new_header, 1)
            replaced = True
            break

    if not replaced:
        # Some files already have dashboard-style header (orders, supplier, reports)
        # but may have a title inside. We skip them for now.
        pass

    # Standardize search input styling in header to match dashboard
    old_search_inputs = [
        r'className="w-full rounded-full border-none bg-surface-container-lowest py-3 pl-12 pr-4 text-sm text-on-surface placeholder:text-on-surface-variant/40 focus:ring-2 focus:ring-primary-container/50 transition-all"',
        r'className="w-full rounded-full border-none bg-surface-container-lowest py-2\.5 pl-12 pr-4 text-sm text-on-surface placeholder:text-on-surface-variant/40 focus:ring-1 focus:ring-primary/50"',
        r'className="w-full bg-surface-container-lowest border-none rounded-full py-2\.5 pl-12 pr-4 text-sm font-label focus:ring-2 focus:ring-primary/30 text-on-surface placeholder:text-on-surface-variant/50"',
        r'className="w-full rounded-full border-none bg-surface-container-lowest py-2\.5 pl-12 pr-6 text-sm placeholder-zinc-600 transition-all focus:ring-1 focus:ring-\[#A52A2A\]"',
        r'className="w-full rounded-full border-none bg-surface-container-lowest py-2 pl-10 pr-4 text-sm placeholder:text-zinc-600 focus:ring-1 focus:ring-primary"',
        r'className="bg-surface-container-lowest border-none rounded-full pl-10 pr-4 py-1\.5 text-sm w-40 sm:w-56 lg:w-64 focus:ring-1 focus:ring-primary/50 text-on-surface"',
    ]
    new_search_input = 'className="w-full bg-white border border-[#cbc4d2] rounded-full py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-[#1d1b20] focus:ring-0 text-[#1d1b20] placeholder:text-[#7a7582] transition-colors"'

    for pat in old_search_inputs:
        if pat in content:
            content = content.replace(pat, new_search_input, 1)
            break

    # Standardize search icon color
    old_search_icons = [
        r'<span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant group-focus-within:text-primary transition-colors">',
        r'<span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant">',
        r'<span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-xl">',
        r'<span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500 transition-colors group-focus-within:text-\[#A52A2A\]">',
        r'<span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-sm text-zinc-500">',
        r'<span className="material-symbols-outlined absolute left-3 text-on-surface-variant text-sm">',
    ]
    new_search_icon = '<span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#7a7582]">'

    for pat in old_search_icons:
        if pat in content:
            content = content.replace(pat, new_search_icon, 1)
            break

    with open(path, "w", encoding="utf-8") as f:
        f.write(content)
    print(f"UPDATED: {rel}")

print("Done.")
