// ZAPP ENGINE - Instant Page Builder with Shareable Action Packs
// Creates the marketplace ecosystem for ACCID HTML Builder!

class ZappEngine {
    constructor() {
        this.packs = [];
        this.loadBuiltInPacks();
        console.log('⚡ ZAPP Engine initialized!');
    }

    /**
     * Load built-in starter packs
     */
    loadBuiltInPacks() {
        this.packs = [
            // PACK 1: Contact Form
            {
                id: 'contact-form',
                name: 'Contact Form',
                description: 'Professional contact form with heading and submit button',
                author: 'ACCID',
                version: '1.0',
                category: 'forms',
                tags: ['form', 'contact', 'email', 'business'],
                thumbnail: '📧',
                modules: [
                    {
                        type: 'text',
                        content: '<h2>Get In Touch</h2><p>We\'d love to hear from you!</p>',
                        fontSize: '32px',
                        textAlign: 'center',
                        order: 0
                    },
                    {
                        type: 'form',
                        fields: [
                            { type: 'text', name: 'name', placeholder: 'Your Name', required: true },
                            { type: 'email', name: 'email', placeholder: 'Your Email', required: true },
                            { type: 'textarea', name: 'message', placeholder: 'Your Message', required: true }
                        ],
                        submitText: 'Send Message',
                        action: '/api/contact',
                        order: 1
                    }
                ]
            },

            // PACK 2: Hero Section
            {
                id: 'hero-section',
                name: 'Hero Section',
                description: 'Eye-catching hero with headline, subtext, and call-to-action button',
                author: 'ACCID',
                version: '1.0',
                category: 'landing',
                tags: ['hero', 'cta', 'landing', 'homepage'],
                thumbnail: '🎯',
                modules: [
                    {
                        type: 'section',
                        layoutType: 'centered',
                        backgroundColor: '#667eea',
                        padding: '80px 20px',
                        order: 0,
                        children: [
                            {
                                type: 'text',
                                content: '<h1 style="color: white; font-size: 48px; margin-bottom: 20px;">Build Stunning Websites in Minutes</h1><p style="color: rgba(255,255,255,0.9); font-size: 20px;">No coding required. Just drag, drop, and publish.</p>',
                                textAlign: 'center'
                            },
                            {
                                type: 'button',
                                text: 'Get Started Free',
                                url: '#signup',
                                style: 'primary',
                                size: 'large'
                            }
                        ]
                    }
                ]
            },

            // PACK 3: Three Column Features
            {
                id: 'three-features',
                name: '3-Column Features',
                description: 'Showcase three key features side-by-side',
                author: 'ACCID',
                version: '1.0',
                category: 'content',
                tags: ['features', 'benefits', 'columns', 'services'],
                thumbnail: '📊',
                modules: [
                    {
                        type: 'text',
                        content: '<h2>Why Choose Us?</h2>',
                        fontSize: '36px',
                        textAlign: 'center',
                        order: 0
                    },
                    {
                        type: 'row',
                        columns: 3,
                        order: 1,
                        children: [
                            {
                                type: 'text',
                                content: '<h3>⚡ Lightning Fast</h3><p>Built for speed and performance</p>',
                                textAlign: 'center'
                            },
                            {
                                type: 'text',
                                content: '<h3>🎨 Beautiful Design</h3><p>Gorgeous templates out of the box</p>',
                                textAlign: 'center'
                            },
                            {
                                type: 'text',
                                content: '<h3>🔒 Secure</h3><p>Enterprise-grade security</p>',
                                textAlign: 'center'
                            }
                        ]
                    }
                ]
            },

            // PACK 4: Pricing Table
            {
                id: 'pricing-table',
                name: 'Pricing Table',
                description: 'Three-tier pricing cards with features and CTAs',
                author: 'ACCID',
                version: '1.0',
                category: 'ecommerce',
                tags: ['pricing', 'plans', 'subscription', 'saas'],
                thumbnail: '💰',
                modules: [
                    {
                        type: 'text',
                        content: '<h2>Choose Your Plan</h2><p>Start free, upgrade when you need to</p>',
                        fontSize: '36px',
                        textAlign: 'center',
                        order: 0
                    },
                    {
                        type: 'row',
                        columns: 3,
                        order: 1,
                        children: [
                            {
                                type: 'section',
                                backgroundColor: '#f8f9fa',
                                padding: '30px',
                                borderRadius: '8px',
                                children: [
                                    { type: 'text', content: '<h3>Starter</h3><h2>$0<small>/mo</small></h2><ul><li>1 Website</li><li>Basic Templates</li><li>Community Support</li></ul>' },
                                    { type: 'button', text: 'Start Free', style: 'secondary' }
                                ]
                            },
                            {
                                type: 'section',
                                backgroundColor: '#667eea',
                                padding: '30px',
                                borderRadius: '8px',
                                children: [
                                    { type: 'text', content: '<h3 style="color: white;">Pro</h3><h2 style="color: white;">$29<small style="color: white;">/mo</small></h2><ul style="color: white;"><li>10 Websites</li><li>Premium Templates</li><li>Priority Support</li></ul>' },
                                    { type: 'button', text: 'Upgrade Now', style: 'primary' }
                                ]
                            },
                            {
                                type: 'section',
                                backgroundColor: '#f8f9fa',
                                padding: '30px',
                                borderRadius: '8px',
                                children: [
                                    { type: 'text', content: '<h3>Business</h3><h2>$99<small>/mo</small></h2><ul><li>Unlimited Sites</li><li>Custom Templates</li><li>Dedicated Support</li></ul>' },
                                    { type: 'button', text: 'Contact Sales', style: 'secondary' }
                                ]
                            }
                        ]
                    }
                ]
            },

            // PACK 5: Image Gallery
            {
                id: 'image-gallery',
                name: 'Image Gallery',
                description: '6-image grid gallery with captions',
                author: 'ACCID',
                version: '1.0',
                category: 'media',
                tags: ['gallery', 'images', 'portfolio', 'photos'],
                thumbnail: '🖼️',
                modules: [
                    {
                        type: 'text',
                        content: '<h2>Our Work</h2>',
                        fontSize: '36px',
                        textAlign: 'center',
                        order: 0
                    },
                    {
                        type: 'row',
                        columns: 3,
                        order: 1,
                        children: [
                            { type: 'image', src: '../placeholder/placeholder.gif', caption: 'Project 1', sizingMode: 'cover' },
                            { type: 'image', src: '../placeholder/placeholder.gif', caption: 'Project 2', sizingMode: 'cover' },
                            { type: 'image', src: '../placeholder/placeholder.gif', caption: 'Project 3', sizingMode: 'cover' }
                        ]
                    },
                    {
                        type: 'row',
                        columns: 3,
                        order: 2,
                        children: [
                            { type: 'image', src: '../placeholder/placeholder.gif', caption: 'Project 4', sizingMode: 'cover' },
                            { type: 'image', src: '../placeholder/placeholder.gif', caption: 'Project 5', sizingMode: 'cover' },
                            { type: 'image', src: '../placeholder/placeholder.gif', caption: 'Project 6', sizingMode: 'cover' }
                        ]
                    }
                ]
            },

            // PACK 6: Testimonial Section
            {
                id: 'testimonials',
                name: 'Testimonials',
                description: 'Customer testimonials with quotes and names',
                author: 'ACCID',
                version: '1.0',
                category: 'social-proof',
                tags: ['testimonials', 'reviews', 'quotes', 'customers'],
                thumbnail: '💬',
                modules: [
                    {
                        type: 'text',
                        content: '<h2>What Our Customers Say</h2>',
                        fontSize: '36px',
                        textAlign: 'center',
                        order: 0
                    },
                    {
                        type: 'row',
                        columns: 2,
                        order: 1,
                        children: [
                            {
                                type: 'text',
                                content: '<blockquote style="font-style: italic; font-size: 18px; border-left: 4px solid #667eea; padding-left: 20px;">"This product changed my life! Highly recommend."</blockquote><p style="font-weight: 600; margin-top: 10px;">— Sarah Johnson, CEO</p>'
                            },
                            {
                                type: 'text',
                                content: '<blockquote style="font-style: italic; font-size: 18px; border-left: 4px solid #667eea; padding-left: 20px;">"Best decision we ever made for our business."</blockquote><p style="font-weight: 600; margin-top: 10px;">— Mike Chen, Founder</p>'
                            }
                        ]
                    }
                ]
            },

            // PACK 7: FAQ Section
            {
                id: 'faq-section',
                name: 'FAQ Section',
                description: 'Frequently asked questions with answers',
                author: 'ACCID',
                version: '1.0',
                category: 'content',
                tags: ['faq', 'help', 'questions', 'support'],
                thumbnail: '❓',
                modules: [
                    {
                        type: 'text',
                        content: '<h2>Frequently Asked Questions</h2>',
                        fontSize: '36px',
                        textAlign: 'center',
                        order: 0
                    },
                    {
                        type: 'text',
                        content: '<h3>How does it work?</h3><p>Simply drag and drop modules onto your page, customize the content, and publish when ready!</p>',
                        order: 1
                    },
                    {
                        type: 'text',
                        content: '<h3>Is it free?</h3><p>Yes! We offer a generous free tier. Upgrade to Pro for advanced features.</p>',
                        order: 2
                    },
                    {
                        type: 'text',
                        content: '<h3>Can I use my own images?</h3><p>Absolutely! Upload your own images or link to external URLs.</p>',
                        order: 3
                    }
                ]
            },

            // PACK 8: Footer
            {
                id: 'footer',
                name: 'Footer',
                description: 'Complete footer with links, social media, and copyright',
                author: 'ACCID',
                version: '1.0',
                category: 'navigation',
                tags: ['footer', 'links', 'social', 'copyright'],
                thumbnail: '🦶',
                modules: [
                    {
                        type: 'section',
                        backgroundColor: '#2d3748',
                        padding: '40px 20px',
                        order: 0,
                        children: [
                            {
                                type: 'row',
                                columns: 3,
                                children: [
                                    {
                                        type: 'text',
                                        content: '<h4 style="color: white;">Company</h4><ul style="color: rgba(255,255,255,0.8); list-style: none; padding: 0;"><li><a href="#about" style="color: inherit;">About Us</a></li><li><a href="#careers" style="color: inherit;">Careers</a></li><li><a href="#press" style="color: inherit;">Press</a></li></ul>'
                                    },
                                    {
                                        type: 'text',
                                        content: '<h4 style="color: white;">Support</h4><ul style="color: rgba(255,255,255,0.8); list-style: none; padding: 0;"><li><a href="#help" style="color: inherit;">Help Center</a></li><li><a href="#contact" style="color: inherit;">Contact Us</a></li><li><a href="#status" style="color: inherit;">System Status</a></li></ul>'
                                    },
                                    {
                                        type: 'text',
                                        content: '<h4 style="color: white;">Legal</h4><ul style="color: rgba(255,255,255,0.8); list-style: none; padding: 0;"><li><a href="#privacy" style="color: inherit;">Privacy Policy</a></li><li><a href="#terms" style="color: inherit;">Terms of Service</a></li><li><a href="#cookies" style="color: inherit;">Cookie Policy</a></li></ul>'
                                    }
                                ]
                            },
                            {
                                type: 'text',
                                content: '<p style="color: rgba(255,255,255,0.6); text-align: center; margin-top: 30px;">© 2025 Your Company. All rights reserved.</p>'
                            }
                        ]
                    }
                ]
            },

            // PACK 9: Newsletter Signup
            {
                id: 'newsletter',
                name: 'Newsletter Signup',
                description: 'Email capture form for newsletter subscriptions',
                author: 'ACCID',
                version: '1.0',
                category: 'forms',
                tags: ['newsletter', 'email', 'subscribe', 'marketing'],
                thumbnail: '📬',
                modules: [
                    {
                        type: 'section',
                        backgroundColor: '#f7fafc',
                        padding: '60px 20px',
                        order: 0,
                        children: [
                            {
                                type: 'text',
                                content: '<h2>Stay Updated</h2><p>Get the latest news and updates delivered to your inbox</p>',
                                textAlign: 'center'
                            },
                            {
                                type: 'form',
                                fields: [
                                    { type: 'email', name: 'email', placeholder: 'Enter your email', required: true }
                                ],
                                submitText: 'Subscribe',
                                action: '/api/subscribe',
                                inline: true
                            }
                        ]
                    }
                ]
            },

            // PACK 10: About Me / Bio
            {
                id: 'about-me',
                name: 'About Me',
                description: 'Personal bio section with photo and description',
                author: 'ACCID',
                version: '1.0',
                category: 'personal',
                tags: ['about', 'bio', 'profile', 'personal'],
                thumbnail: '👤',
                modules: [
                    {
                        type: 'text',
                        content: '<h2>About Me</h2>',
                        fontSize: '36px',
                        textAlign: 'center',
                        order: 0
                    },
                    {
                        type: 'row',
                        columns: 2,
                        order: 1,
                        children: [
                            {
                                type: 'image',
                                src: '../placeholder/placeholder.gif',
                                caption: 'Your Name',
                                sizingMode: 'cover',
                                borderRadius: '50%',
                                maxWidth: '300px'
                            },
                            {
                                type: 'text',
                                content: '<h3>Hi, I\'m Your Name!</h3><p>I\'m a passionate developer, designer, and creator. I love building things that make a difference.</p><p>When I\'m not coding, you can find me hiking, reading, or trying new coffee shops.</p><p><a href="mailto:you@example.com">Get in touch →</a></p>'
                            }
                        ]
                    }
                ]
            }
        ];

        console.log(`⚡ Loaded ${this.packs.length} built-in ZAPP packs`);
    }

    /**
     * Apply a ZAPP pack (instant page creation!)
     */
    applyPack(packId) {
        const pack = this.packs.find(p => p.id === packId);
        if (!pack) {
            console.error(`ZAPP pack not found: ${packId}`);
            return false;
        }

        console.log(`⚡ ZAPP! Applying "${pack.name}"...`);

        const builderData = HTMLModuleBlobber.getData();
        if (!builderData) {
            console.error('No builder data found');
            return false;
        }

        // Get current max order
        const maxOrder = builderData.modules.reduce((max, m) => Math.max(max, m.order || 0), -1);
        let currentOrder = maxOrder + 1;

        // Add all modules from the pack
        pack.modules.forEach((moduleData, index) => {
            // Create module using registry
            const moduleDef = window.moduleRegistry.get(moduleData.type);
            if (!moduleDef) {
                console.warn(`Module type not found: ${moduleData.type}, skipping`);
                return;
            }

            // Create module with pack data
            const newModule = moduleDef.create();

            // Override with pack properties
            Object.assign(newModule, moduleData);

            // Ensure unique ID
            newModule.id = `${moduleData.type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

            // Set order
            newModule.order = currentOrder++;

            // Add to builder data
            builderData.modules.push(newModule);
            builderData.moduleRegistry[newModule.id] = newModule;

            // Record in history
            if (window.actionHistory) {
                window.actionHistory.record('add', {
                    module: newModule,
                    moduleType: moduleData.type
                }, `ZAPP: Added ${moduleData.type} from "${pack.name}"`);
            }
        });

        // Save to localStorage
        localStorage.setItem('htmlBuilderData', JSON.stringify(builderData));

        // Re-render
        if (window.renderModulesForEditing) {
            window.renderModulesForEditing(builderData);
        }

        console.log(`✅ ZAPP complete! Added ${pack.modules.length} modules from "${pack.name}"`);
        return true;
    }

    /**
     * Export current selection as ZAPP pack
     */
    exportCurrentPage() {
        const builderData = HTMLModuleBlobber.getData();
        if (!builderData || !builderData.modules || builderData.modules.length === 0) {
            alert('No modules to export!');
            return null;
        }

        const pack = {
            id: `custom-${Date.now()}`,
            name: prompt('Enter ZAPP name:', 'My Custom Pack') || 'Custom Pack',
            description: prompt('Enter description:', 'Custom page layout') || 'Custom page layout',
            author: 'You',
            version: '1.0',
            category: 'custom',
            tags: ['custom'],
            thumbnail: '✨',
            modules: builderData.modules.map(m => {
                // Clone module, remove system properties
                const cleanModule = JSON.parse(JSON.stringify(m));
                delete cleanModule.id; // Will be regenerated on import
                return cleanModule;
            }),
            created: new Date().toISOString()
        };

        // Download as JSON
        const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${pack.id}.zapp.json`;
        a.click();
        URL.revokeObjectURL(url);

        console.log('✅ ZAPP pack exported!', pack);
        return pack;
    }

    /**
     * Import ZAPP pack from JSON file
     */
    importPackFromFile(fileInput) {
        const file = fileInput.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const pack = JSON.parse(e.target.result);

                // Validate pack structure
                if (!pack.modules || !Array.isArray(pack.modules)) {
                    alert('Invalid ZAPP pack format!');
                    return;
                }

                // Add to packs list
                this.packs.push(pack);

                // Apply immediately
                this.applyPack(pack.id);

                alert(`✅ ZAPP "${pack.name}" imported and applied!`);
            } catch (error) {
                console.error('Failed to import ZAPP:', error);
                alert('Failed to import ZAPP pack. Invalid JSON format.');
            }
        };
        reader.readAsText(file);
    }

    /**
     * Get packs by category
     */
    getPacksByCategory(category) {
        return this.packs.filter(p => p.category === category);
    }

    /**
     * Search packs by tag or name
     */
    searchPacks(query) {
        const lowerQuery = query.toLowerCase();
        return this.packs.filter(p =>
            p.name.toLowerCase().includes(lowerQuery) ||
            p.description.toLowerCase().includes(lowerQuery) ||
            p.tags.some(tag => tag.includes(lowerQuery))
        );
    }
}

// Create global instance
window.zappEngine = new ZappEngine();

console.log('✅ zapp-engine.js loaded');
console.log('⚡ ZAPP ready to go! Use window.zappEngine.applyPack(id) to apply packs');
