#!/bin/bash
# Import iFixit galleries to Waypoint Galaxy

ACCID_URL="http://localhost:9847"
GALLERIES_DIR="/Volumes/SpiffyMagic/ACCID/ACCID_SINGLE/_BACKUPS/ifixit-galleries"

echo "🌱 Bulk Importing to Waypoint Galaxy..."
echo "🎯 Target: $ACCID_URL"
echo "📂 Source: $GALLERIES_DIR"
echo ""

success_count=0
total_count=0

for gallery_file in "$GALLERIES_DIR"/*.json; do
    if [ -f "$gallery_file" ]; then
        filename=$(basename "$gallery_file" .json)
        echo "📤 Importing $filename..."

        # Read gallery data
        gallery_data=$(cat "$gallery_file")

        # Create JSON payload
        payload=$(cat <<EOF
{
  "gallery_data": $gallery_data,
  "gallery_id": "$filename",
  "user_id": "ifixit-seed"
}
EOF
)

        # POST to API
        response=$(curl -s -X POST \
            -H "Content-Type: application/json" \
            -d "$payload" \
            "$ACCID_URL/api/waypoint-universe/import")

        # Check if successful
        if echo "$response" | grep -q '"success":true'; then
            echo "   ✅ Success!"
            ((success_count++))
        else
            echo "   ❌ Failed"
            echo "   Error: $response"
        fi

        ((total_count++))
    fi
done

echo ""
echo "=================================================="
echo "🌟 Import Complete!"
echo "   Galleries imported: $success_count/$total_count"
echo ""
echo "🌌 Check galaxy at: $ACCID_URL/waypoint-galaxy"
