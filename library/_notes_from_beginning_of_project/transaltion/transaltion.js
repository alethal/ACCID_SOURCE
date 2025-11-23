// ============================================================================
// ACCID INTERNATIONALIZATION SYSTEM
// Template-based translations for global developers
// ============================================================================

class AccidI18n {
  constructor() {
    this.currentLanguage = 'en';
    this.translations = new Map();
    this.fallbackLanguage = 'en';

    // Supported languages
    this.supportedLanguages = {
      'en': { name: 'English', flag: '🇺🇸' },
      'es': { name: 'Español', flag: '🇪🇸' },
      'fr': { name: 'Français', flag: '🇫🇷' },
      'de': { name: 'Deutsch', flag: '🇩🇪' },
      'pt': { name: 'Português', flag: '🇧🇷' },
      'zh': { name: '中文', flag: '🇨🇳' },
      'ja': { name: '日本語', flag: '🇯🇵' },
      'ko': { name: '한국어', flag: '🇰🇷' },
      'ru': { name: 'Русский', flag: '🇷🇺' },
      'ar': { name: 'العربية', flag: '🇸🇦' }
    };

    this.init();
  }

  async init() {
    // Detect user's preferred language
    this.detectUserLanguage();

    // Load translation files
    await this.loadTranslations();

    // Apply translations to the page
    this.translatePage();

    // Add language switcher to form
    this.addLanguageSwitcher();
  }

  detectUserLanguage() {
    // Check user preference from previous session
    const saved = localStorage.getItem('accid-language');
    if (saved && this.supportedLanguages[saved]) {
      this.currentLanguage = saved;
      return;
    }

    // Detect from browser
    const browserLang = navigator.language.substring(0, 2);
    if (this.supportedLanguages[browserLang]) {
      this.currentLanguage = browserLang;
    }
  }

  async loadTranslations() {
    try {
      // Load current language
      const response = await fetch(`/i18n/${this.currentLanguage}.json`);
      if (response.ok) {
        const translations = await response.json();
        this.translations.set(this.currentLanguage, translations);
      }

      // Always load English as fallback
      if (this.currentLanguage !== 'en') {
        const enResponse = await fetch(`/i18n/en.json`);
        if (enResponse.ok) {
          const enTranslations = await enResponse.json();
          this.translations.set('en', enTranslations);
        }
      }

      console.log(`✅ Loaded translations for: ${this.currentLanguage}`);
    } catch (error) {
      console.warn('Could not load translations:', error);
    }
  }

  translatePage() {
    // Find all elements with translation keys
    document.querySelectorAll('[data-i18n]').forEach(element => {
      const key = element.getAttribute('data-i18n');
      const translation = this.t(key);

      if (element.tagName === 'INPUT' && element.type !== 'submit') {
        // Handle input placeholders
        if (element.hasAttribute('placeholder')) {
          element.placeholder = translation;
        }
      } else {
        // Handle text content
        element.textContent = translation;
      }
    });

    // Handle form labels specifically
    document.querySelectorAll('label[data-i18n]').forEach(label => {
      const key = label.getAttribute('data-i18n');
      const translation = this.t(key);

      // Preserve any required asterisk
      const required = label.querySelector('.required');
      label.textContent = translation;
      if (required) {
        label.appendChild(required);
      }
    });
  }

  t(key, params = {}) {
    // Get translation from current language
    let translation = this.getTranslation(this.currentLanguage, key);

    // Fallback to English if not found
    if (!translation) {
      translation = this.getTranslation(this.fallbackLanguage, key);
    }

    // If still not found, return the key
    if (!translation) {
      console.warn(`Translation missing for key: ${key}`);
      return key;
    }

    // Replace parameters
    return this.replaceParams(translation, params);
  }

  getTranslation(language, key) {
    const translations = this.translations.get(language);
    if (!translations) return null;

    // Support nested keys like "form.project.name"
    const keys = key.split('.');
    let value = translations;

    for (const k of keys) {
      value = value[k];
      if (value === undefined) return null;
    }

    return value;
  }

  replaceParams(text, params) {
    return text.replace(/\{(\w+)\}/g, (match, key) => {
      return params[key] || match;
    });
  }

  async switchLanguage(language) {
    if (!this.supportedLanguages[language]) {
      console.error(`Unsupported language: ${language}`);
      return;
    }

    this.currentLanguage = language;
    localStorage.setItem('accid-language', language);

    // Load new translations
    await this.loadTranslations();

    // Re-translate the page
    this.translatePage();

    // Update language switcher
    this.updateLanguageSwitcher();

    console.log(`✅ Switched to ${this.supportedLanguages[language].name}`);
  }

  addLanguageSwitcher() {
    // Add language switcher to the form
    const form = document.getElementById('accid-form');
    if (!form) return;

    const languageSwitcher = document.createElement('div');
    languageSwitcher.className = 'language-switcher';
    languageSwitcher.innerHTML = `
      <fieldset style="border: 2px solid #007cba; background: #f0f8ff;">
        <legend data-i18n="language.title">🌍 Language / Idioma / Langue</legend>
        <div class="form-group">
          <label for="language-select" data-i18n="language.choose">Choose your language:</label>
          <select id="language-select" onchange="window.accidI18n.switchLanguage(this.value)">
            ${Object.entries(this.supportedLanguages).map(([code, info]) => `
              <option value="${code}" ${code === this.currentLanguage ? 'selected' : ''}>
                ${info.flag} ${info.name}
              </option>
            `).join('')}
          </select>
          <div class="form-help" data-i18n="language.help">Interface language (translations by AI)</div>
        </div>
      </fieldset>
    `;

    // Insert at the top of the form
    form.insertBefore(languageSwitcher, form.firstChild);
  }

  updateLanguageSwitcher() {
    const select = document.getElementById('language-select');
    if (select) {
      select.value = this.currentLanguage;
    }
  }
}

// ============================================================================
// TRANSLATION TEMPLATE GENERATOR
// ============================================================================

class TranslationTemplateGenerator {
  constructor() {
    this.baseTemplate = {};
  }

  // Extract all translatable strings from the HTML
  generateTranslationTemplate() {
    const template = {
      language: {
        title: "🌍 Language / Idioma / Langue",
        choose: "Choose your language:",
        help: "Interface language (translations by AI)"
      },
      form: {
        title: "🚀 ACCID Project Configuration",
        project: {
          title: "🎯 Project Basics",
          name: "Project Name",
          name_help: "Your main project name",
          type: "Project Type",
          type_help: "Choose your project type",
          notes: "Project Notes",
          notes_help: "Optional notes about your project"
        },
        gitlab: {
          title: "🦊 GitLab Configuration",
          user: "GitLab Username",
          user_help: "Your GitLab username",
          group: "GitLab Group (Optional)",
          group_help: "Leave empty for personal repos",
          host: "GitLab Host",
          host_help: "Choose your GitLab instance"
        },
        environments: {
          title: "🌐 Environments",
          staging_project: "Staging Project",
          staging_project_help: "Optional staging environment",
          staging_url: "Staging URL",
          staging_url_help: "URL for staging environment",
          prod_project: "Production Project",
          prod_project_help: "Optional production environment",
          prod_url: "Production URL",
          prod_url_help: "URL for production environment"
        },
        tunneling: {
          title: "🌍 Localhost.run Tunneling",
          custom_domain: "Custom Domain",
          custom_domain_help: "Your registered domain in localhost.run",
          subdomain: "Subdomain",
          subdomain_help: "Creates: myproject.mydomain.com"
        },
        react: {
          title: "⚛️ React Settings",
          node_version: "Node.js Version",
          package_manager: "Package Manager"
        },
        backup: {
          title: "💾 Backup",
          location: "Backup Location (Optional)",
          location_help: "Where you store project backups"
        },
        custom: {
          title: "⚙️ Custom Fields",
          description: "Add your own fields to store any project data you need.",
          add_button: "➕ Add Custom Field",
          field_name: "Field Name",
          field_name_help: "Use UPPERCASE_WITH_UNDERSCORES format",
          field_type: "Field Type",
          display_label: "Display Label",
          help_text: "Help Text (Optional)",
          help_text_placeholder: "Description of what this field is for",
          field_value: "Field Value",
          remove_button: "🗑️ Remove Field"
        },
        types: {
          html: "🌐 HTML/CSS/JS",
          react: "⚛️ React App",
          text_input: "Text Input",
          text_area: "Text Area",
          url: "URL",
          email: "Email",
          number: "Number",
          date: "Date",
          checkbox: "Checkbox"
        },
        submit: "🚀 Generate ACCID Configuration"
      },
      placeholders: {
        project_name: "my-awesome-project",
        username: "your-username",
        company_name: "company-name",
        staging_url: "https://staging.myproject.com",
        prod_url: "https://myproject.com",
        custom_domain: "mydomain.com",
        subdomain: "myproject",
        backup_url: "https://dropbox.com/my-backups",
        custom_field: "MY_CUSTOM_FIELD",
        custom_label: "My Custom Field",
        custom_help: "Description of what this field is for",
        custom_value: "Enter the value for this field"
      }
    };

    return template;
  }

  // Generate translation files for all supported languages
  async generateAllTranslations() {
    const baseTemplate = this.generateTranslationTemplate();
    const languages = ['es', 'fr', 'de', 'pt', 'zh', 'ja', 'ko', 'ru', 'ar'];

    console.log('📝 Base template:', JSON.stringify(baseTemplate, null, 2));
    console.log('🌍 Ready to translate into:', languages.join(', '));

    return baseTemplate;
  }
}

// ============================================================================
// INITIALIZE
// ============================================================================

// Global instance
window.accidI18n = new AccidI18n();
window.translationGenerator = new TranslationTemplateGenerator();

console.log('🌍 ACCID i18n system ready!');