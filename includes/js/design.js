// kyzok patch: the merged page hides the WebKitty runtime and ships no theme
// CSS files. These helpers keep WebKitty's storage keys and radio state, and
// only touch runtime nodes when they exist.
function setLayout(theme) {
    storage.set('theme', theme);
    if (ui.initialScreen) {
        if (theme == 'compact') {
            ui.initialScreen.classList.add('compact');
        } else {
            ui.initialScreen.classList.remove('compact');
        }
    }
    if (ui.clickToStartText) {
        if (theme == 'compact') {
            ui.clickToStartText.innerText = getChainLabel(user.exploitChain) || '';
        } else {
            ui.clickToStartText.innerText = (window.lang && window.lang.clickToStart) || 'Click to Start';
        }
    }
}

function setTheme(color) {
    storage.set('color', color);
}

function loadLayout() {
    var savedTheme = storage.getString('theme', 'index');

    // Find the radio button matching the saved layout
    var radioElement = document.querySelector('input[name="theme"][value="' + savedTheme + '"]');

    // Fallback if the saved layout doesn't exist or is invalid
    if (!radioElement) {
        savedTheme = 'index';
        radioElement = document.querySelector('input[name="theme"][value="index"]');
        storage.set('theme', 'index');
    }

    if (ui.initialScreen) {
        if (savedTheme == 'compact') {
            ui.initialScreen.classList.add('compact');
        } else {
            ui.initialScreen.classList.remove('compact');
        }
    }
    if (ui.clickToStartText) {
        if (savedTheme == 'compact') {
            ui.clickToStartText.textContent = getChainLabel(user.exploitChain) || '';
        } else {
            ui.clickToStartText.textContent = (window.lang && window.lang.clickToStart) || 'Click to Start';
        }
    }
    if (radioElement) {
        radioElement.checked = true;
    }
}

function loadTheme() {
    var savedColor = storage.getString('color', 'default');

    // Find the radio button matching the saved theme
    var radioElement = document.querySelector('input[name="colorTheme"][value="' + savedColor + '"]');

    // Fallback if the saved theme doesn't exist or is invalid
    if (!radioElement) {
        savedColor = 'default';
        radioElement = document.querySelector('input[name="colorTheme"][value="default"]');
        storage.set('color', 'default');
        setTheme(savedColor);
    }
    if (radioElement) {
        radioElement.checked = true;
    }
}
