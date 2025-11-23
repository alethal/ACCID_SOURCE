"""
Waypoint Universe - Shared Knowledge Graph System
Merges waypoints from multiple galleries into a unified semantic network
Uses JSON files only - no database required

This module is completely independent and can be imported into app.py
All file I/O is handled here - app.py just calls the methods
"""

import json
import logging
from pathlib import Path
from datetime import datetime
from typing import Dict, List, Optional
from difflib import SequenceMatcher

logger = logging.getLogger(__name__)

class WaypointUniverse:
    """Manages the waypoint universe - a shared knowledge graph of waypoints"""

    def __init__(self, universe_dir: Path):
        """Initialize universe with a directory for storing universe data"""
        self.universe_dir = Path(universe_dir)
        self.universe_dir.mkdir(parents=True, exist_ok=True)
        self.universe_file = self.universe_dir / "waypoint-universe.json"
        self.universe = self._load_universe()

    def _load_universe(self) -> Dict:
        """Load universe from JSON file or create new one"""
        if self.universe_file.exists():
            with open(self.universe_file, 'r') as f:
                return json.load(f)

        return {
            "metadata": {
                "version": "1.0",
                "created": datetime.now().isoformat(),
                "last_updated": datetime.now().isoformat(),
                "total_waypoints": 0,
                "total_galleries": 0,
                "total_users": 0
            },
            "waypoints": [],
            "term_index": {},
            "galleries": []
        }

    def _save_universe(self):
        """Save universe to JSON file"""
        try:
            self.universe["metadata"]["last_updated"] = datetime.now().isoformat()
            with open(self.universe_file, 'w') as f:
                json.dump(self.universe, f, indent=2)
            logger.info(f"✅ Universe saved: {self.universe_file}")
        except Exception as e:
            logger.error(f"❌ Failed to save universe: {e}")
            raise

    def _generate_waypoint_id(self, title: str) -> str:
        """Generate unique waypoint ID from title"""
        import hashlib
        clean_title = title.lower().replace(" ", "-")[:20]
        hash_suffix = hashlib.md5(title.encode()).hexdigest()[:6]
        return f"wp-{clean_title}-{hash_suffix}"

    def _calculate_string_similarity(self, s1: str, s2: str) -> float:
        """Calculate string similarity (0-1)"""
        return SequenceMatcher(None, s1.lower(), s2.lower()).ratio()

    def _find_similar_waypoints(self, new_wp: Dict, threshold: float = 0.6) -> List[Dict]:
        """Find waypoints in universe similar to new_wp"""
        similar = []

        for existing_wp in self.universe["waypoints"]:
            # Jaccard similarity on terms
            shared = len(set(new_wp["infoTerms"]) & set(existing_wp["infoTerms"]))
            unique = len(set(new_wp["infoTerms"]) | set(existing_wp["infoTerms"]))

            if unique == 0:
                continue

            term_similarity = shared / unique

            # String similarity on titles
            title_similarity = self._calculate_string_similarity(
                new_wp["title"],
                existing_wp["title"]
            )

            # Combined score (70% terms, 30% title)
            score = (term_similarity * 0.7) + (title_similarity * 0.3)

            if score >= threshold:
                similar.append(existing_wp)

        # Sort by frequency (most popular first)
        return sorted(similar, key=lambda x: x.get("frequency", 0), reverse=True)

    def _build_connections(self, waypoint_id: str):
        """Build connections for a waypoint based on shared terms"""
        wp = next((w for w in self.universe["waypoints"] if w["id"] == waypoint_id), None)
        if not wp:
            return

        wp["connections"] = []

        for other_wp in self.universe["waypoints"]:
            if wp["id"] == other_wp["id"]:
                continue

            shared_terms = list(set(wp["infoTerms"]) & set(other_wp["infoTerms"]))

            if shared_terms:
                strength = len(shared_terms) / len(wp["infoTerms"])
                wp["connections"].append({
                    "waypoint_id": other_wp["id"],
                    "shared_terms": shared_terms,
                    "strength": round(strength, 2)
                })

        # Sort by strength
        wp["connections"].sort(key=lambda x: x["strength"], reverse=True)

    def _update_term_index(self):
        """Rebuild term index for fast search"""
        self.universe["term_index"] = {}

        for wp in self.universe["waypoints"]:
            for term in wp.get("infoTerms", []):
                term_lower = term.lower()
                if term_lower not in self.universe["term_index"]:
                    self.universe["term_index"][term_lower] = []
                self.universe["term_index"][term_lower].append(wp["id"])

    def import_gallery(self, gallery_data: Dict, gallery_id: str, user_id: str) -> Dict:
        """Import waypoints from a gallery.json"""
        results = {
            "waypoints_imported": 0,
            "waypoints_merged": 0,
            "new_waypoints": 0,
            "gallery_id": gallery_id,
            "user_id": user_id
        }

        # Extract waypoints from all photos
        new_waypoints = []
        for photo in gallery_data.get("photos", []):
            for wp in photo.get("sub-points", []):
                new_waypoints.append({
                    "title": wp.get("title"),
                    "description": wp.get("description"),
                    "infoTerms": wp.get("infoTerms", []),
                    "type": wp.get("type", "info"),
                    "source_photo": photo.get("filename"),
                    "source_gallery": gallery_id,
                    "user_id": user_id,
                    "date_added": datetime.now().isoformat()
                })

        results["waypoints_imported"] = len(new_waypoints)

        # Process each waypoint
        for new_wp in new_waypoints:
            similar = self._find_similar_waypoints(new_wp)

            if similar:
                # Merge into existing waypoint
                existing_wp = similar[0]
                existing_wp["frequency"] = existing_wp.get("frequency", 1) + 1

                # Add source
                existing_wp["sources"].append({
                    "gallery_id": gallery_id,
                    "user_id": user_id,
                    "photo": new_wp["source_photo"],
                    "date_added": new_wp["date_added"]
                })

                # Add as variant if title differs
                if new_wp["title"] != existing_wp["title"]:
                    if "variants" not in existing_wp:
                        existing_wp["variants"] = []
                    existing_wp["variants"].append({
                        "title": new_wp["title"],
                        "description": new_wp["description"],
                        "source": gallery_id
                    })

                results["waypoints_merged"] += 1
            else:
                # Add as new waypoint
                wp_id = self._generate_waypoint_id(new_wp["title"])
                new_wp["id"] = wp_id
                new_wp["frequency"] = 1
                new_wp["sources"] = [{
                    "gallery_id": gallery_id,
                    "user_id": user_id,
                    "photo": new_wp["source_photo"],
                    "date_added": new_wp["date_added"]
                }]
                new_wp["variants"] = []
                new_wp["connections"] = []

                self.universe["waypoints"].append(new_wp)
                results["new_waypoints"] += 1

        # Update metadata
        self.universe["metadata"]["total_waypoints"] = len(self.universe["waypoints"])

        # Track gallery
        gallery_entry = next(
            (g for g in self.universe["galleries"] if g["gallery_id"] == gallery_id),
            None
        )
        if not gallery_entry:
            self.universe["galleries"].append({
                "gallery_id": gallery_id,
                "user_id": user_id,
                "waypoint_count": results["new_waypoints"],
                "created": datetime.now().isoformat()
            })
            self.universe["metadata"]["total_galleries"] += 1

        # Rebuild connections and index
        for wp in self.universe["waypoints"]:
            self._build_connections(wp["id"])
        self._update_term_index()

        # Save
        self._save_universe()

        return results

    def search(self, query: str, limit: int = 10) -> List[Dict]:
        """Search waypoints by term"""
        query_lower = query.lower()
        results = []

        for wp in self.universe["waypoints"]:
            # Check if term matches any infoTerms
            if any(query_lower in term.lower() for term in wp.get("infoTerms", [])):
                results.append({
                    "id": wp["id"],
                    "title": wp["title"],
                    "frequency": wp.get("frequency", 1),
                    "sources_count": len(wp.get("sources", [])),
                    "galleries": list(set(s["gallery_id"] for s in wp.get("sources", [])))
                })

        # Sort by frequency
        results.sort(key=lambda x: x["frequency"], reverse=True)
        return results[:limit]

    def get_related(self, waypoint_id: str) -> Optional[Dict]:
        """Get waypoint and its related waypoints"""
        wp = next((w for w in self.universe["waypoints"] if w["id"] == waypoint_id), None)
        if not wp:
            return None

        return {
            "waypoint": wp,
            "related": wp.get("connections", [])[:10],
            "sources": wp.get("sources", []),
            "variants": wp.get("variants", [])
        }

    def get_stats(self) -> Dict:
        """Get universe statistics"""
        term_freq = {}
        for term, wp_ids in self.universe["term_index"].items():
            term_freq[term] = len(wp_ids)

        top_terms = sorted(term_freq.items(), key=lambda x: x[1], reverse=True)[:10]

        return {
            "total_waypoints": len(self.universe["waypoints"]),
            "total_galleries": len(self.universe["galleries"]),
            "total_terms": len(self.universe["term_index"]),
            "top_terms": [{"term": t, "frequency": f} for t, f in top_terms],
            "metadata": self.universe["metadata"]
        }

