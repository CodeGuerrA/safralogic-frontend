/**
 * Sidebar + Header Profile Logic for SafraLogic Dashboard
 * - Sidebar responsive behavior (mobile/destkop collapse)
 * - Header profile rendering (name/role/initials) from localStorage
 * - Dropdown profile link wiring based on current path depth
 */

(function() {
    'use strict';

    var ROLE_LABELS = {
        'AGRONOMO': 'Agrônomo',
        'DEV': 'Desenvolvedor'
    };

    function formatRole(role) {
        return ROLE_LABELS[String(role || '').toUpperCase()] || role || '';
    }

    var PROFILE_STORAGE_KEY = 'safraLogic_userProfile_v1';
    var SETTINGS_STORAGE_KEY = 'safraLogic_userSettings_v1';
    var DEFAULT_PROFILE = {
        name: 'Usuário',
        username: '',
        userId: '',
        role: '',
        email: '',
        phone: '',
        department: '',
        location: ''
    };
    var DEFAULT_SETTINGS = {
        compactMode: false,
        reducedMotion: false,
        hideHeaderContext: false,
        autoCollapseSidebar: false,
        notificationDuration: 'normal'
    };

    function clone(obj) {
        return JSON.parse(JSON.stringify(obj));
    }

    function getJwtProfile() {
        if (typeof TokenService === 'undefined') return null;
        var info = TokenService.getUserInfo();
        if (!info) return null;
        return {
            name: info.name,
            username: info.preferred_username || info.username || '',
            userId: info.userId || '',
            email: info.email,
            role: info.role,
            phone: '',
            department: '',
            location: ''
        };
    }

    function deriveUsername(profile) {
        if (profile.username) return String(profile.username).trim().toLowerCase();
        if (profile.email && String(profile.email).indexOf('@') !== -1) {
            return String(profile.email).split('@')[0].trim().toLowerCase();
        }
        var base = String(profile.name || '').trim().toLowerCase();
        if (typeof base.normalize === 'function') {
            base = base.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        }
        base = base.replace(/[^\w\s.-]/g, ' ').replace(/\s+/g, '.').replace(/\.+/g, '.').replace(/^\./, '').replace(/\.$/, '');
        return base || 'usuario';
    }

    function readProfile() {
        try {
            var jwtProfile = getJwtProfile();
            var raw = localStorage.getItem(PROFILE_STORAGE_KEY);
            if (raw) {
                var parsed = JSON.parse(raw);
                // Se o e-mail do JWT difere do perfil salvo, o usuário logado é outro: usa JWT
                if (jwtProfile && parsed.email && parsed.email !== jwtProfile.email) {
                    return normalizeProfile(jwtProfile);
                }
                return normalizeProfile(parsed);
            }
            // Sem perfil salvo: usa dados reais do JWT
            return normalizeProfile(jwtProfile || clone(DEFAULT_PROFILE));
        } catch (err) {
            return normalizeProfile(getJwtProfile() || clone(DEFAULT_PROFILE));
        }
    }

    function normalizeProfile(input) {
        var profile = Object.assign({}, DEFAULT_PROFILE, input || {});
        profile.name = String(profile.name || '').trim() || DEFAULT_PROFILE.name;
        profile.username = deriveUsername(profile);
        profile.userId = String(profile.userId || '').trim();
        profile.role = String(profile.role || '').trim();
        profile.email = String(profile.email || '').trim();
        profile.phone = String(profile.phone || '').trim();
        profile.department = String(profile.department || '').trim();
        profile.location = String(profile.location || '').trim();
        profile.initials = getInitials(profile.name);
        return profile;
    }

    function saveProfile(input) {
        var profile = normalizeProfile(input);
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
        return profile;
    }

    function readSettings() {
        try {
            var raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
            if (!raw) return normalizeSettings(clone(DEFAULT_SETTINGS));
            var parsed = JSON.parse(raw);
            return normalizeSettings(parsed);
        } catch (err) {
            return normalizeSettings(clone(DEFAULT_SETTINGS));
        }
    }

    function normalizeSettings(input) {
        var settings = Object.assign({}, DEFAULT_SETTINGS, input || {});
        settings.compactMode = !!settings.compactMode;
        settings.reducedMotion = !!settings.reducedMotion;
        settings.hideHeaderContext = !!settings.hideHeaderContext;
        settings.autoCollapseSidebar = !!settings.autoCollapseSidebar;
        settings.notificationDuration = settings.notificationDuration === 'short' || settings.notificationDuration === 'long'
            ? settings.notificationDuration
            : 'normal';
        return settings;
    }

    function saveSettings(input) {
        var settings = normalizeSettings(input);
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
        if (settings.autoCollapseSidebar) {
            localStorage.setItem('sidebarCollapsed', 'true');
        } else {
            localStorage.setItem('sidebarCollapsed', 'false');
        }
        return settings;
    }

    function getInitials(name) {
        var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
        if (!parts.length) return 'SL';
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }

    function getProfileHref() {
        var path = (window.location.pathname || '').toLowerCase();
        return path.indexOf('/views/') !== -1 ? 'profile.html' : 'views/profile.html';
    }

    function findProfileLink(menu) {
        var links = menu.querySelectorAll('a.dropdown-item');
        for (var i = 0; i < links.length; i++) {
            var label = (links[i].textContent || '').trim().toLowerCase();
            if (label === 'perfil') return links[i];
        }
        return null;
    }

    function applyHeaderProfile(profile, root) {
        var scope = root || document;
        var trigger = scope.getElementById('profileDropdown');
        if (!trigger) return;

        var avatarEl = trigger.querySelector('.rounded-circle');
        var nameEl = trigger.querySelector('.fw-semibold');
        var roleEl = trigger.querySelector('.text-muted.small');

        if (avatarEl) avatarEl.textContent = profile.initials;
        if (nameEl) nameEl.textContent = profile.name;
        if (roleEl) roleEl.textContent = formatRole(profile.role);

        var wrapper = trigger.closest('.dropdown');
        var menu = wrapper ? wrapper.querySelector('.dropdown-menu') : null;
        if (menu) {
            var profileLink = findProfileLink(menu);
            if (profileLink) {
                profileLink.setAttribute('href', getProfileHref());
            }
        }
    }

    function applyGlobalSettings(settings, rootDoc) {
        var doc = rootDoc || document;
        if (!doc || !doc.body) return;

        // Adiciona classe para desativar transições temporariamente (evita o "pulo" no carregamento)
        doc.body.classList.add('no-transition');

        doc.body.classList.toggle('pref-compact-ui', settings.compactMode);
        doc.body.classList.toggle('pref-reduced-motion', settings.reducedMotion);
        doc.body.classList.toggle('pref-hide-header-context', settings.hideHeaderContext);

        // Lógica de Sidebar: 
        // 1. Se autoCollapseSidebar estiver ON, colapsa sempre (desktop).
        // 2. Se autoCollapseSidebar estiver OFF, respeita o último estado manual do usuário (localStorage).
        var isMobile = window.innerWidth < 992;
        var manualState = localStorage.getItem('sidebarCollapsed') === 'true';
        var shouldCollapse = settings.autoCollapseSidebar || (!isMobile && manualState);

        if (shouldCollapse && !isMobile) {
            doc.body.classList.add('sidebar-collapsed');
        } else if (!settings.autoCollapseSidebar && !manualState) {
            // Só remove se não for auto-colapsar e o estado manual também for expandido
            doc.body.classList.remove('sidebar-collapsed');
        }

        // Força processamento de estilo e remove a trava de transição
        // no próximo frame de animação para garantir que o estado inicial foi aplicado sem animação
        requestAnimationFrame(function() {
            doc.body.classList.remove('no-transition');
        });
    }

    window.UserSettings = {
        load: function() {
            return readSettings();
        },
        save: function(input) {
            var settings = saveSettings(input);
            applyGlobalSettings(settings, document);
            return settings;
        },
        apply: function(rootDoc) {
            var settings = readSettings();
            applyGlobalSettings(settings, rootDoc || document);
            return settings;
        },
        reset: function() {
            localStorage.removeItem(SETTINGS_STORAGE_KEY);
            var settings = readSettings();
            applyGlobalSettings(settings, document);
            return settings;
        },
        defaults: function() {
            return clone(DEFAULT_SETTINGS);
        }
    };

    window.UserProfile = {
        load: function() {
            return readProfile();
        },
        save: function(input) {
            var profile = saveProfile(input);
            applyHeaderProfile(profile, document);
            return profile;
        },
        reset: function() {
            localStorage.removeItem(PROFILE_STORAGE_KEY);
            var profile = readProfile();
            applyHeaderProfile(profile, document);
            return profile;
        },
        applyToHeader: function(root) {
            var profile = readProfile();
            applyHeaderProfile(profile, root || document);
            return profile;
        },
        defaults: function() {
            return clone(DEFAULT_PROFILE);
        }
    };
})();

document.addEventListener('DOMContentLoaded', function() {
    if (window.UserSettings) {
        window.UserSettings.apply(document);
    }

    if (window.UserProfile) {
        window.UserProfile.applyToHeader(document);
    }

    var sidebar = document.querySelector('.sidebar');
    var toggleBtnMobile = document.getElementById('sidebarToggleMobile');
    var toggleBtnDesktop = document.getElementById('sidebarToggleDesktop');
    if (!sidebar) return;

    var backdrop = document.querySelector('.sidebar-backdrop');
    if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.className = 'sidebar-backdrop';
        document.body.appendChild(backdrop);
    }

    function toggleMobileSidebar() {
        sidebar.classList.toggle('show');
        backdrop.classList.toggle('show');
        document.body.style.overflow = sidebar.classList.contains('show') ? 'hidden' : '';
    }

    function closeMobileSidebar() {
        sidebar.classList.remove('show');
        backdrop.classList.remove('show');
        document.body.style.overflow = '';
    }

    function toggleDesktopSidebar() {
        document.body.classList.toggle('sidebar-collapsed');
        var isCollapsed = document.body.classList.contains('sidebar-collapsed');
        localStorage.setItem('sidebarCollapsed', isCollapsed);
    }

    if (toggleBtnMobile) {
        toggleBtnMobile.addEventListener('click', function(e) {
            e.stopPropagation();
            toggleMobileSidebar();
        });
    }

    if (toggleBtnDesktop) {
        toggleBtnDesktop.addEventListener('click', function(e) {
            e.stopPropagation();
            toggleDesktopSidebar();
        });
    }

    backdrop.addEventListener('click', function() {
        if (sidebar.classList.contains('show')) {
            closeMobileSidebar();
        }
    });

    var navLinks = document.querySelectorAll('.sidebar-link');
    navLinks.forEach(function(link) {
        link.addEventListener('click', function() {
            if (window.innerWidth < 992 && sidebar.classList.contains('show')) {
                closeMobileSidebar();
            }
        });
    });

    window.addEventListener('resize', function() {
        if (window.innerWidth >= 992 && sidebar.classList.contains('show')) {
            closeMobileSidebar();
        }
    });
});
