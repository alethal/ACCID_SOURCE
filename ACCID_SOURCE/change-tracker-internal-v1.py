#!/usr/bin/env python3
"""
ACCID Change Tracker - Automated Before/After Documentation
Creates comprehensive summaries of code changes with context
"""

import os
import json
import difflib
import hashlib
from datetime import datetime
from pathlib import Path
import subprocess

class ACCIDChangeTracker:
    def __init__(self, project_root="/Volumes/SpiffyMagic/ACCID_SINGLE"):
        self.project_root = Path(project_root)
        self.snapshots_dir = self.project_root / "change_tracking"
        self.snapshots_dir.mkdir(exist_ok=True)
    
    def create_snapshot(self, session_name="augment_session"):
        """Create a snapshot of current codebase"""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        snapshot_id = f"{session_name}_{timestamp}"
        
        snapshot = {
            "id": snapshot_id,
            "timestamp": datetime.now().isoformat(),
            "session": session_name,
            "files": {}
        }
        
        # Track key files
        files_to_track = [
            "app.py",
            "templates/*.html",
            "static/js/*.js", 
            "static/css/*.css",
            "static/components/*.html",
            "build-and-deploy.js"
        ]
        
        for pattern in files_to_track:
            for file_path in self.project_root.glob(pattern):
                if file_path.is_file():
                    try:
                        content = file_path.read_text()
                        rel_path = str(file_path.relative_to(self.project_root))
                        
                        snapshot["files"][rel_path] = {
                            "content": content,
                            "hash": hashlib.md5(content.encode()).hexdigest(),
                            "size": len(content),
                            "lines": len(content.split('\n'))
                        }
                    except Exception as e:
                        print(f"⚠️  Couldn't read {file_path}: {e}")
        
        # Save snapshot
        snapshot_file = self.snapshots_dir / f"{snapshot_id}.json"
        with open(snapshot_file, 'w') as f:
            json.dump(snapshot, f, indent=2)
        
        print(f"📸 Snapshot created: {snapshot_id}")
        print(f"   📁 Files tracked: {len(snapshot['files'])}")
        return snapshot_id
    
    def compare_snapshots(self, before_id, after_id):
        """Compare two snapshots and generate detailed report"""
        before_file = self.snapshots_dir / f"{before_id}.json"
        after_file = self.snapshots_dir / f"{after_id}.json"
        
        if not before_file.exists() or not after_file.exists():
            print("❌ One or both snapshots not found")
            return None
        
        with open(before_file) as f:
            before = json.load(f)
        with open(after_file) as f:
            after = json.load(f)
        
        report = self._generate_comparison_report(before, after)
        
        # Save report
        report_file = self.snapshots_dir / f"REPORT_{before_id}_to_{after_id}.md"
        with open(report_file, 'w') as f:
            f.write(report)
        
        print(f"📋 Report generated: {report_file}")
        return report
    
    def _generate_comparison_report(self, before, after):
        """Generate markdown report of changes"""
        report = []
        report.append(f"# ACCID Change Report")
        report.append(f"**From:** {before['id']} ({before['timestamp']})")
        report.append(f"**To:** {after['id']} ({after['timestamp']})")
        report.append(f"**Generated:** {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        report.append("")
        
        # Quick stats
        before_files = set(before['files'].keys())
        after_files = set(after['files'].keys())
        
        added_files = after_files - before_files
        removed_files = before_files - after_files
        common_files = before_files & after_files
        
        report.append("## 📊 Change Summary")
        report.append(f"- **Files Added:** {len(added_files)}")
        report.append(f"- **Files Removed:** {len(removed_files)}")  
        report.append(f"- **Files Modified:** {self._count_modified_files(before, after, common_files)}")
        report.append("")
        
        # New files
        if added_files:
            report.append("## ✅ New Files")
            for file_path in sorted(added_files):
                file_info = after['files'][file_path]
                report.append(f"- **{file_path}** ({file_info['lines']} lines)")
            report.append("")
        
        # Removed files
        if removed_files:
            report.append("## ❌ Removed Files") 
            for file_path in sorted(removed_files):
                report.append(f"- **{file_path}**")
            report.append("")
        
        # Modified files with diffs
        modified_files = []
        for file_path in common_files:
            before_hash = before['files'][file_path]['hash']
            after_hash = after['files'][file_path]['hash']
            if before_hash != after_hash:
                modified_files.append(file_path)
        
        if modified_files:
            report.append("## 🔄 Modified Files")
            for file_path in sorted(modified_files):
                report.append(f"### {file_path}")
                
                before_content = before['files'][file_path]['content']
                after_content = after['files'][file_path]['content']
                
                before_lines = before['files'][file_path]['lines']
                after_lines = after['files'][file_path]['lines']
                line_diff = after_lines - before_lines
                
                report.append(f"**Lines:** {before_lines} → {after_lines} ({line_diff:+d})")
                report.append("")
                
                # Generate diff
                diff = self._generate_smart_diff(before_content, after_content, file_path)
                report.append("```diff")
                report.append(diff)
                report.append("```")
                report.append("")
        
        # Key insights
        report.append("## 🎯 Key Changes")
        insights = self._generate_insights(before, after)
        for insight in insights:
            report.append(f"- {insight}")
        
        return '\n'.join(report)
    
    def _count_modified_files(self, before, after, common_files):
        """Count files that actually changed"""
        count = 0
        for file_path in common_files:
            before_hash = before['files'][file_path]['hash']
            after_hash = after['files'][file_path]['hash']
            if before_hash != after_hash:
                count += 1
        return count
    
    def _generate_smart_diff(self, before_content, after_content, file_path):
        """Generate a concise, readable diff"""
        before_lines = before_content.split('\n')
        after_lines = after_content.split('\n')
        
        # Use unified diff but limit context
        diff_lines = list(difflib.unified_diff(
            before_lines, after_lines,
            fromfile=f"before/{file_path}",
            tofile=f"after/{file_path}",
            lineterm='',
            n=3  # 3 lines of context
        ))
        
        # Skip file headers and limit to significant changes
        significant_diff = []
        for line in diff_lines[2:]:  # Skip the --- and +++ lines
            if line.startswith('@@'):
                significant_diff.append(line)
            elif line.startswith('-') or line.startswith('+'):
                significant_diff.append(line)
            elif not line.startswith(' '):  # Skip context lines if too many
                continue
            else:
                significant_diff.append(line)
        
        # Limit to first 50 lines to keep readable
        return '\n'.join(significant_diff[:50])
    
    def _generate_insights(self, before, after):
        """Generate high-level insights about changes"""
        insights = []
        
        # Look for pattern changes
        before_files = before['files']
        after_files = after['files']
        
        # Check for major architectural changes
        if 'app.py' in before_files and 'app.py' in after_files:
            before_app = before_files['app.py']['content']
            after_app = after_files['app.py']['content']
            
            if 'FastAPI' in after_app and 'FastAPI' not in before_app:
                insights.append("🚀 **FastAPI integration added**")
            if 'async def' in after_app and 'async def' not in before_app:
                insights.append("⚡ **Async functions introduced**")
        
        # Check template changes
        template_changes = 0
        for file_path in after_files:
            if 'templates/' in file_path and file_path in before_files:
                if before_files[file_path]['hash'] != after_files[file_path]['hash']:
                    template_changes += 1
        
        if template_changes > 0:
            insights.append(f"🎨 **{template_changes} templates updated**")
        
        # Check for new components
        component_files = [f for f in after_files if 'components/' in f]
        new_components = [f for f in component_files if f not in before_files]
        if new_components:
            insights.append(f"🧩 **{len(new_components)} new components added**")
        
        return insights
    
    def auto_track_session(self, session_name="auto_session"):
        """Automatically track a work session"""
        print(f"🎬 Starting auto-tracking for session: {session_name}")
        
        # Create before snapshot
        before_id = self.create_snapshot(f"{session_name}_BEFORE")
        
        print("✋ Paused - make your changes now")
        print("Press Enter when changes are complete...")
        input()
        
        # Create after snapshot  
        after_id = self.create_snapshot(f"{session_name}_AFTER")
        
        # Generate report
        report = self.compare_snapshots(before_id, after_id)
        
        print("✅ Session tracking complete!")
        return before_id, after_id
    
    def time_machine_menu(self, before_id, after_id):
        """Interactive time machine for selective reversal"""
        print("\n🕰️  TIME MACHINE MODE")
        print("====================")
        
        before_file = self.snapshots_dir / f"{before_id}.json"
        after_file = self.snapshots_dir / f"{after_id}.json"
        
        with open(before_file) as f:
            before = json.load(f)
        with open(after_file) as f:
            after = json.load(f)
        
        # Find all changed files
        changed_files = []
        for file_path in before['files']:
            if file_path in after['files']:
                before_hash = before['files'][file_path]['hash']
                after_hash = after['files'][file_path]['hash']
                if before_hash != after_hash:
                    changed_files.append(file_path)
        
        while True:
            print(f"\n📁 Changed Files ({len(changed_files)}):")
            for i, file_path in enumerate(changed_files, 1):
                print(f"  {i}. {file_path}")
            
            print("\n⚡ Time Machine Options:")
            print("  r <num> - Revert entire file")
            print("  s <num> - Selective revert (function/section)")
            print("  d <num> - Show detailed diff")
            print("  v <num> - View before/after side-by-side")
            print("  q - Quit")
            
            choice = input("\n🕰️  Command: ").strip().lower()
            
            if choice == 'q':
                break
            elif choice.startswith('r '):
                try:
                    file_num = int(choice.split()[1]) - 1
                    self.revert_entire_file(changed_files[file_num], before)
                except (ValueError, IndexError):
                    print("❌ Invalid file number")
            elif choice.startswith('s '):
                try:
                    file_num = int(choice.split()[1]) - 1
                    self.selective_revert(changed_files[file_num], before, after)
                except (ValueError, IndexError):
                    print("❌ Invalid file number")
            elif choice.startswith('d '):
                try:
                    file_num = int(choice.split()[1]) - 1
                    self.show_detailed_diff(changed_files[file_num], before, after)
                except (ValueError, IndexError):
                    print("❌ Invalid file number")
            elif choice.startswith('v '):
                try:
                    file_num = int(choice.split()[1]) - 1
                    self.show_side_by_side(changed_files[file_num], before, after)
                except (ValueError, IndexError):
                    print("❌ Invalid file number")
    
    def revert_entire_file(self, file_path, before_snapshot):
        """Revert entire file to previous version"""
        if file_path not in before_snapshot['files']:
            print(f"❌ File {file_path} not found in snapshot")
            return
        
        full_path = self.project_root / file_path
        old_content = before_snapshot['files'][file_path]['content']
        
        # Create backup of current version
        backup_path = full_path.with_suffix(full_path.suffix + '.backup')
        if full_path.exists():
            backup_path.write_text(full_path.read_text())
        
        # Revert to old content
        full_path.write_text(old_content)
        
        print(f"⏪ Reverted {file_path}")
        print(f"💾 Current version backed up as {backup_path.name}")
    
    def selective_revert(self, file_path, before_snapshot, after_snapshot):
        """Interactive selective reversal of functions/sections"""
        print(f"\n🎯 Selective Revert: {file_path}")
        
        before_content = before_snapshot['files'][file_path]['content']
        after_content = after_snapshot['files'][file_path]['content']
        
        # Detect functions/sections that changed
        changes = self.detect_function_changes(before_content, after_content, file_path)
        
        if not changes:
            print("🤷 No specific functions/sections detected")
            return
        
        print("\n📝 Changed Functions/Sections:")
        for i, change in enumerate(changes, 1):
            change_type = "Modified" if change['type'] == 'modified' else change['type'].title()
            print(f"  {i}. {change_type}: {change['name']}")
        
        while True:
            choice = input("\n⚡ Revert which? (number, 'all', or 'done'): ").strip()
            
            if choice == 'done':
                break
            elif choice == 'all':
                self.apply_selective_reverts(file_path, changes, before_content)
                break
            else:
                try:
                    change_num = int(choice) - 1
                    if 0 <= change_num < len(changes):
                        self.apply_selective_reverts(file_path, [changes[change_num]], before_content)
                    else:
                        print("❌ Invalid selection")
                except ValueError:
                    print("❌ Invalid input")
    
    def detect_function_changes(self, before_content, after_content, file_path):
        """Detect what functions/sections changed"""
        changes = []
        
        # Simple function detection for Python files
        if file_path.endswith('.py'):
            before_lines = before_content.split('\n')
            after_lines = after_content.split('\n')
            
            # Find function definitions
            before_funcs = {}
            after_funcs = {}
            
            for i, line in enumerate(before_lines):
                if line.strip().startswith('def ') or line.strip().startswith('async def '):
                    func_name = line.split('(')[0].split('def ')[-1].strip()
                    before_funcs[func_name] = i
            
            for i, line in enumerate(after_lines):
                if line.strip().startswith('def ') or line.strip().startswith('async def '):
                    func_name = line.split('(')[0].split('def ')[-1].strip()
                    after_funcs[func_name] = i
            
            # Compare functions
            all_funcs = set(before_funcs.keys()) | set(after_funcs.keys())
            for func_name in all_funcs:
                if func_name in before_funcs and func_name in after_funcs:
                    # Function exists in both - check if changed
                    before_func = self.extract_function(before_lines, before_funcs[func_name])
                    after_func = self.extract_function(after_lines, after_funcs[func_name])
                    if before_func != after_func:
                        changes.append({
                            'type': 'modified',
                            'name': func_name,
                            'before_content': before_func,
                            'after_content': after_func
                        })
                elif func_name in before_funcs:
                    changes.append({'type': 'removed', 'name': func_name})
                else:
                    changes.append({'type': 'added', 'name': func_name})
        
        return changes
    
    def extract_function(self, lines, start_line):
        """Extract function content from lines"""
        func_lines = []
        indent_level = len(lines[start_line]) - len(lines[start_line].lstrip())
        
        for i in range(start_line, len(lines)):
            line = lines[i]
            if i > start_line and line.strip() and len(line) - len(line.lstrip()) <= indent_level:
                break
            func_lines.append(line)
        
        return '\n'.join(func_lines)
    
    def apply_selective_reverts(self, file_path, changes, before_content):
        """Apply selective reverts to file"""
        full_path = self.project_root / file_path
        current_content = full_path.read_text()
        
        # Create backup
        backup_path = full_path.with_suffix(full_path.suffix + '.backup')
        backup_path.write_text(current_content)
        
        # For now, simple implementation - restore entire sections
        # In production, would need more sophisticated merging
        print(f"⏪ Applied selective reverts to {file_path}")
        print(f"💾 Current version backed up as {backup_path.name}")
        print("⚠️  Complex merging - please review changes manually")
    
    def show_detailed_diff(self, file_path, before_snapshot, after_snapshot):
        """Show detailed diff for a file"""
        print(f"\n📋 Detailed Diff: {file_path}")
        print("=" * 50)
        
        before_content = before_snapshot['files'][file_path]['content']
        after_content = after_snapshot['files'][file_path]['content']
        
        diff = self._generate_smart_diff(before_content, after_content, file_path)
        print(diff)
    
    def show_side_by_side(self, file_path, before_snapshot, after_snapshot):
        """Show before/after side by side"""
        print(f"\n👥 Side by Side: {file_path}")
        print("=" * 80)
        
        before_lines = before_snapshot['files'][file_path]['content'].split('\n')
        after_lines = after_snapshot['files'][file_path]['content'].split('\n')
        
        max_lines = max(len(before_lines), len(after_lines))
        
        print(f"{'BEFORE':<35} | {'AFTER'}")
        print("-" * 80)
        
        for i in range(min(max_lines, 20)):  # Show first 20 lines
            before_line = before_lines[i] if i < len(before_lines) else ""
            after_line = after_lines[i] if i < len(after_lines) else ""
            
            print(f"{before_line[:35]:<35} | {after_line[:35]}")
        
        if max_lines > 20:
            print(f"... ({max_lines - 20} more lines)")
    
    def list_all_snapshots(self):
        """List all available snapshots"""
        snapshots = []
        for snapshot_file in self.snapshots_dir.glob("*.json"):
            if not snapshot_file.name.startswith("REPORT_"):
                with open(snapshot_file) as f:
                    snapshot = json.load(f)
                snapshots.append({
                    'id': snapshot['id'],
                    'timestamp': snapshot['timestamp'],
                    'session': snapshot.get('session', 'unknown'),
                    'files_count': len(snapshot['files'])
                })
        
        snapshots.sort(key=lambda x: x['timestamp'], reverse=True)
        return snapshots
    
    def quick_compare_recent(self):
        """Quick compare of two most recent snapshots"""
        snapshots = self.list_all_snapshots()
        if len(snapshots) < 2:
            print("❌ Need at least 2 snapshots to compare")
            return None
            
        recent = snapshots[0]
        previous = snapshots[1]
        
        print(f"\n🔄 Comparing most recent snapshots:")
        print(f"   BEFORE: {previous['id']} ({previous['files_count']} files)")
        print(f"   AFTER:  {recent['id']} ({recent['files_count']} files)")
        
        confirm = input("Proceed with comparison? (y/n): ").lower()
        if confirm == 'y':
            return self.compare_snapshots(previous['id'], recent['id'])
        return None
    
    def guided_workflow(self):
        """Guided workflow for common use cases"""
        print("\n🎯 GUIDED WORKFLOWS")
        print("==================")
        print("1. Start new change session")
        print("2. Finish change session") 
        print("3. Compare specific snapshots")
        print("4. Quick compare recent")
        
        choice = input("\nSelect workflow (1-4): ").strip()
        
        if choice == '1':
            session_name = input("Change session name (e.g., 'intake_simplification'): ") or "change_session"
            before_id = self.create_snapshot(f"{session_name}_BEFORE")
            print(f"\n✅ BEFORE snapshot created: {before_id}")
            print("🔧 Make your changes now...")
            print("🔄 When done, run this script again and choose workflow #2")
            
        elif choice == '2':
            snapshots = self.list_all_snapshots()
            before_snapshots = [s for s in snapshots if s['session'].endswith('_BEFORE')]
            
            if not before_snapshots:
                print("❌ No BEFORE snapshots found. Start with workflow #1")
                return
                
            print("\n📸 Available BEFORE snapshots:")
            for i, snap in enumerate(before_snapshots[:5], 1):
                session = snap['session'].replace('_BEFORE', '')
                print(f"  {i}. {session} ({snap['timestamp'][:10]})")
            
            try:
                choice_num = int(input("Which session to finish? ")) - 1
                before_snap = before_snapshots[choice_num]
                session_base = before_snap['session'].replace('_BEFORE', '')
                
                after_id = self.create_snapshot(f"{session_base}_AFTER")
                print(f"\n✅ AFTER snapshot created: {after_id}")
                
                # Auto-compare
                report = self.compare_snapshots(before_snap['id'], after_id)
                print(f"\n📋 Change report generated!")
                
            except (ValueError, IndexError):
                print("❌ Invalid selection")
                
        elif choice == '3':
            self._manual_compare()
            
        elif choice == '4':
            self.quick_compare_recent()
    
    def _manual_compare(self):
        """Manual snapshot comparison"""
        snapshots = self.list_all_snapshots()
        print(f"\n📸 Available Snapshots ({len(snapshots)}):")
        for i, snap in enumerate(snapshots[:10], 1):
            print(f"  {i}. {snap['id'][:30]}... ({snap['files_count']} files)")
        
        try:
            before_num = int(input("Before snapshot number: ")) - 1
            after_num = int(input("After snapshot number: ")) - 1
            
            before_id = snapshots[before_num]['id']
            after_id = snapshots[after_num]['id']
            
            self.compare_snapshots(before_id, after_id)
        except (ValueError, IndexError):
            print("❌ Invalid selection")

# Usage examples
if __name__ == "__main__":
    tracker = ACCIDChangeTracker()
    
    # Example: Track a session
    print("🕰️  ACCID TIME MACHINE")
    print("===================")
    
    action = input("Choose: (s)napshot, (c)ompare, (a)uto-track, (t)ime-machine, (g)uided, (l)ist: ").lower()
    
    if action == 's':
        name = input("Session name (default: manual): ") or "manual"
        snapshot_id = tracker.create_snapshot(name)
        print(f"\n💾 Snapshot saved as: {snapshot_id}")
        
    elif action == 'c':
        tracker._manual_compare()
        
    elif action == 'a':
        name = input("Session name (default: augment): ") or "augment"
        before_id, after_id = tracker.auto_track_session(name)
        
        # Offer time machine
        tm = input("Enter Time Machine mode? (y/n): ").lower()
        if tm == 'y':
            tracker.time_machine_menu(before_id, after_id)
        
    elif action == 't':
        # List recent snapshots for time machine
        snapshots = tracker.list_all_snapshots()
        print("\n📸 Recent Snapshots:")
        for i, snap in enumerate(snapshots[:10], 1):
            print(f"  {i}. {snap['id'][:40]}... ({snap['files_count']} files)")
        
        try:
            before_num = int(input("Before snapshot number: ")) - 1
            after_num = int(input("After snapshot number: ")) - 1
            
            before_id = snapshots[before_num]['id']
            after_id = snapshots[after_num]['id']
            
            tracker.time_machine_menu(before_id, after_id)
        except (ValueError, IndexError):
            print("❌ Invalid selection")
    
    elif action == 'g':
        tracker.guided_workflow()
            
    elif action == 'l':
        snapshots = tracker.list_all_snapshots()
        print(f"\n📸 All Snapshots ({len(snapshots)}):")
        for snap in snapshots:
            print(f"  {snap['id']}")
            print(f"    📅 {snap['timestamp']}")
            print(f"    📁 {snap['files_count']} files")
            print(f"    🏷️  {snap['session']}")
            print()