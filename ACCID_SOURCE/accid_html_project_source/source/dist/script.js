let counter = 0;


document.addEventListener('DOMContentLoaded', function() {
    updateCounter(0);
});


function updateCounter(change) {
    counter += change;
    document.getElementById('counterDisplay').textContent = counter;

    const display = document.getElementById('counterDisplay');
    display.style.transform = 'scale(1.1)';
    setTimeout(() => display.style.transform = 'scale(1)', 150);
}

function resetCounter() {
    counter = 0;
    document.getElementById('counterDisplay').textContent = counter;

    const display = document.getElementById('counterDisplay');
    display.style.background = '#4CAF50';
    display.style.color = 'white';
    setTimeout(() => {
        display.style.background = 'white';
        display.style.color = '#667eea';
    }, 500);
}
