// pattern-templates.js - Pre-built layout patterns for common use cases

window.PatternTemplates = {

  // Hero Section (Image + Text + Button side-by-side)
  hero: {
    name: '🦸 Hero Section',
    description: 'Full-width hero with image, headline, and call-to-action',
    icon: '🦸',
    modules: [
      {
        type: 'row',
        columnCount: 2,
        gap: '40px',
        padding: '60px 20px',
        backgroundColor: '#f8f9fa'
      },
      {
        type: 'image',
        src: '../placeholder/placeholder.gif',
        caption: '',
        sizingMode: 'auto'
      },
      {
        type: 'text',
        content: '<h1>Welcome to Our Amazing Product</h1><p>Transform your business with our innovative solution. Get started today and see results immediately.</p>',
        fontSize: '18px',
        textAlign: 'left'
      },
      {
        type: 'button',
        text: 'Get Started',
        url: '#signup',
        style: 'primary',
        size: 'large'
      }
    ]
  },

  // Full-Width Banner
  banner: {
    name: '📣 Banner',
    description: 'Eye-catching full-width announcement banner',
    icon: '📣',
    modules: [
      {
        type: 'row',
        columnCount: 1,
        gap: '20px',
        padding: '80px 20px',
        backgroundColor: '#007bff'
      },
      {
        type: 'text',
        content: '<h1 style="color: white;">Special Offer - 50% Off!</h1><p style="color: white;">Limited time only. Don\'t miss out on this incredible deal.</p>',
        fontSize: '24px',
        textAlign: 'center'
      },
      {
        type: 'button',
        text: 'Shop Now',
        url: '#shop',
        style: 'secondary',
        size: 'large'
      }
    ]
  },

  // 3-Column Feature Grid
  features: {
    name: '⭐ Feature Grid',
    description: '3-column layout showcasing key features',
    icon: '⭐',
    modules: [
      {
        type: 'text',
        content: '<h2 style="text-align: center;">Why Choose Us</h2>',
        fontSize: '32px',
        textAlign: 'center'
      },
      {
        type: 'row',
        columnCount: 3,
        gap: '30px',
        padding: '40px 20px',
        backgroundColor: 'transparent'
      },
      {
        type: 'text',
        content: '<h3>⚡ Fast</h3><p>Lightning-fast performance that keeps your users happy.</p>',
        fontSize: '16px',
        textAlign: 'center'
      },
      {
        type: 'text',
        content: '<h3>🔒 Secure</h3><p>Enterprise-grade security to protect your data.</p>',
        fontSize: '16px',
        textAlign: 'center'
      },
      {
        type: 'text',
        content: '<h3>📱 Responsive</h3><p>Works perfectly on all devices and screen sizes.</p>',
        fontSize: '16px',
        textAlign: 'center'
      }
    ]
  },

  // Testimonial Section
  testimonial: {
    name: '💬 Testimonial',
    description: 'Customer testimonial with photo and quote',
    icon: '💬',
    modules: [
      {
        type: 'row',
        columnCount: 2,
        gap: '30px',
        padding: '40px 20px',
        backgroundColor: '#f8f9fa'
      },
      {
        type: 'image',
        src: '../placeholder/placeholder.gif',
        caption: '',
        sizingMode: 'aspect',
        aspectRatio: '1:1'
      },
      {
        type: 'text',
        content: '<p style="font-size: 20px; font-style: italic;">"This product changed my life! I can\'t imagine working without it."</p><p style="margin-top: 20px;"><strong>Jane Doe</strong><br>CEO, Company Inc.</p>',
        fontSize: '16px',
        textAlign: 'left'
      }
    ]
  },

  // Call to Action Section
  cta: {
    name: '📢 Call to Action',
    description: 'Centered CTA with headline and button',
    icon: '📢',
    modules: [
      {
        type: 'row',
        columnCount: 1,
        gap: '20px',
        padding: '60px 20px',
        backgroundColor: '#28a745'
      },
      {
        type: 'text',
        content: '<h2 style="color: white; text-align: center;">Ready to Get Started?</h2><p style="color: white; text-align: center;">Join thousands of satisfied customers today.</p>',
        fontSize: '24px',
        textAlign: 'center'
      },
      {
        type: 'button',
        text: 'Start Free Trial',
        url: '#trial',
        style: 'secondary',
        size: 'large'
      }
    ]
  },

  // Two Column Content
  twoColumn: {
    name: '📄 Two Column',
    description: 'Side-by-side text sections',
    icon: '📄',
    modules: [
      {
        type: 'row',
        columnCount: 2,
        gap: '40px',
        padding: '40px 20px',
        backgroundColor: 'transparent'
      },
      {
        type: 'text',
        content: '<h3>Our Mission</h3><p>We believe in creating products that make a difference. Our mission is to empower businesses with the tools they need to succeed.</p>',
        fontSize: '16px',
        textAlign: 'left'
      },
      {
        type: 'text',
        content: '<h3>Our Vision</h3><p>To be the leading provider of innovative solutions that transform how businesses operate in the digital age.</p>',
        fontSize: '16px',
        textAlign: 'left'
      }
    ]
  }
};

// Helper function to insert a pattern at a specific position
window.insertPattern = function(patternName, position) {
  const pattern = window.PatternTemplates[patternName];
  if (!pattern) {
    console.error('Pattern not found:', patternName);
    return;
  }

  console.log(`📋 Inserting pattern: ${pattern.name} at position ${position}`);

  const data = HTMLModuleBlobber.getData();
  const sortedModules = [...data.modules].sort((a, b) => (a.order || 0) - (b.order || 0));

  // Renumber existing modules
  sortedModules.forEach((m, i) => {
    m.order = i;
  });

  // Shift modules at or after insertion point
  sortedModules.forEach((m, i) => {
    if (i >= position) {
      m.order = i + pattern.modules.length;
    }
  });

  // Create and insert pattern modules
  pattern.modules.forEach((moduleTemplate, index) => {
    const moduleDef = window.moduleRegistry.get(moduleTemplate.type);
    if (!moduleDef) {
      console.error('Module type not found:', moduleTemplate.type);
      return;
    }

    // Create module with pattern data
    const newModule = {
      ...moduleDef.create(),
      ...moduleTemplate,
      id: `${moduleTemplate.type}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      order: position + index
    };

    data.modules.push(newModule);
    data.moduleRegistry[newModule.id] = newModule;
  });

  // Save and re-render
  localStorage.setItem('htmlBuilderData', JSON.stringify(data));
  const builderData = HTMLModuleBlobber.getData();
  renderModulesForEditing(builderData);

  console.log(`✅ Pattern "${pattern.name}" inserted successfully!`);
};