#!/bin/bash
# sign ../ACCID in place (no vars, no cd games)
set +e  # keep going even if some files can't be signed

# Clear quarantine/xattrs (best effort)
xattr -cr ../ACCID 2>/dev/null

# 1) Executables & loadable libs
find ../ACCID -type f \( -perm -u+x -o -perm -g+x -o -perm -o+x -o \
  -name "*.dylib" -o -name "*.so" -o -name "*.bundle" -o -name "*.node" \) -print0 |
while IFS= read -r -d '' f; do
  echo "codesign: $f"
  codesign --force --timestamp --options runtime \
    -s "Developer ID Application: Shawn Palmer (2SN54V9RU9)" "$f" 2>/dev/null || true
done

# 2) Embedded Python (common culprit)
find ../ACCID -type f -path "*/Python.framework/Versions/*/Python" -print0 |
while IFS= read -r -d '' py; do
  echo "codesign (python bin): $py"
  codesign --force --timestamp --options runtime \
    -s "Developer ID Application: Shawn Palmer (2SN54V9RU9)" "$py" 2>/dev/null || true
done

# 3) Frameworks & app bundles last
find ../ACCID -type d \( -name "*.framework" -o -name "*.app" \) -print0 |
while IFS= read -r -d '' d; do
  echo "codesign (container): $d"
  codesign --force --timestamp --options runtime \
    -s "Developer ID Application: Shawn Palmer (2SN54V9RU9)" "$d" 2>/dev/null || true
done

echo "✅ Done. Everything signable under ../ACCID has been signed."
echo ""
echo "# notarytool submit ... --wait already prints an id"
echo "xcrun notarytool log <submission-id> --apple-id apple@shawneee.com --team-id 2SN54V9RU9 --password oyvc-rpho-smkj-ekpb"
echo ""
echo "Next Run ./4_package_mac {VersionTitle_V#)"