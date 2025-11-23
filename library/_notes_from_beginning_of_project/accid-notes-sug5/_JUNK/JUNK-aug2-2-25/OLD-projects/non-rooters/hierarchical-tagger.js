function hierarchicalStealthTag(root = document.body) {
    function tagLevel(element, path = '', level = 0) {
        const levelRunes = ['ᚠ', 'ᚷ', 'ᚺ', 'ᛁ', 'ᛚ', 'ᛋ', 'ᛏ', 'ᛒ', 'ᛖ', 'ᛗ']; // 10 levels
        const rune = levelRunes[level] || 'ᛪ'; // Fallback for deep nesting
        
        let siblingIndex = 1;
        Array.from(element.children).forEach(child => {
            const address = `${rune}${siblingIndex}`;
            const fullPath = path ? `${path}.${address}` : address;
            
            // Add both individual and full path classes
            child.classList.add(address);           // ᚠ1, ᚷ2, etc.
            child.classList.add(fullPath);          // ᚠ1.ᚷ1.ᚺ2
            child.setAttribute('data-path', fullPath);
            
            // Recurse for children
            if (child.children.length > 0) {
                tagLevel(child, fullPath, level + 1);
            }
            
            siblingIndex++;
        });
    }
    
    tagLevel(root);
}

// Usage Examples:
// document.querySelector('.ᚠ1')           // 1st top-level container
// document.querySelectorAll('.ᚷ2')        // All 2nd items at level 2
// document.querySelector('.ᚠ1\\.ᚷ3\\.ᚺ1') // Specific deep path