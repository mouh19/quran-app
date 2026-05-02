// ============== المتغيرات العامة ==============
const audio = new Audio();
let playlist = [];
let currentIndex = -1;
let isPlaying = false;
let repeatMode = 'none'; // 'none', 'one', 'all'
let shuffle = false;
let sleepTimer = null;
let currentSpeed = 1;

// عناصر DOM
const miniPlayer = document.getElementById('miniPlayer');
const fullPlayer = document.getElementById('fullPlayer');
const playBtn = document.getElementById('playBtn');
const miniPlayPause = document.getElementById('miniPlayPause');
// ... جميع العناصر

// ============== تحميل البيانات ==============
async function loadPlaylist() {
    try {
        const response = await fetch('playlist.json');
        playlist = await response.json();
        renderAllRecitations(playlist);
        renderPlaylist();
        loadFavorites();
        loadDownloads();
        // إخفاء شاشة البداية
        document.getElementById('splashScreen').style.display = 'none';
    } catch (error) {
        console.error('فشل تحميل التلاوات:', error);
    }
}

// ============== عرض التلاوات ==============
function renderAllRecitations(items) {
    const container = document.getElementById('allRecitationsList');
    container.innerHTML = items.map((item, index) => `
        <div class="recitation-card" data-index="${index}" onclick="playTrack(${index})">
            <div class="card-content">
                <h3>${item.title}</h3>
                <p>${item.reciter}</p>
            </div>
            <div class="card-play-icon"><i class="fas fa-play"></i></div>
        </div>
    `).join('');
}

// ============== تشغيل تلاوة ==============
function playTrack(index) {
    currentIndex = index;
    const track = playlist[index];
    audio.src = track.src;
    audio.playbackRate = currentSpeed;
    audio.play();
    updatePlayerUI(track);
    isPlaying = true;
    updatePlayButtons();
    showFullPlayer();
}

// ============== التحكم في التشغيل ==============
function togglePlay() {
    if (!audio.src) return;
    if (isPlaying) {
        audio.pause();
    } else {
        audio.play();
    }
    isPlaying = !isPlaying;
    updatePlayButtons();
}

// ============== تحديث الأزرار ==============
function updatePlayButtons() {
    const icon = isPlaying ? 'fa-pause' : 'fa-play';
    playBtn.innerHTML = `<i class="fas ${icon} fa-2x"></i>`;
    miniPlayPause.innerHTML = `<i class="fas ${icon}"></i>`;
}

// ============== شريط التقدم ==============
audio.addEventListener('timeupdate', () => {
    if (!audio.duration) return;
    const percent = (audio.currentTime / audio.duration) * 100;
    document.getElementById('progressFill').style.width = `${percent}%`;
    document.getElementById('miniProgress').style.width = `${percent}%`;
    document.getElementById('currentTime').textContent = formatTime(audio.currentTime);
    document.getElementById('durationTime').textContent = formatTime(audio.duration);
});

function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`;
}

// ============== تقدم 5 أو 10 ثواني (ضغط مطول) ==============
let skipInterval;
function startSkip(seconds) {
    skipInterval = setInterval(() => {
        audio.currentTime = Math.min(audio.duration, audio.currentTime + seconds);
    }, 300); // يكرر التقدم كل 300 مللي ثانية أثناء الضغط
}
function stopSkip() {
    clearInterval(skipInterval);
}

document.getElementById('skipForward5').addEventListener('mousedown', () => startSkip(5));
document.getElementById('skipForward5').addEventListener('mouseup', stopSkip);
document.getElementById('skipForward5').addEventListener('mouseleave', stopSkip);
document.getElementById('skipForward5').addEventListener('touchstart', (e) => { e.preventDefault(); startSkip(5); });
document.getElementById('skipForward5').addEventListener('touchend', stopSkip);

document.getElementById('skipBack10').addEventListener('mousedown', () => startSkip(-10));
// ... نفس الأحداث للرجوع

// ============== تغيير السرعة ==============
function setSpeed(speed) {
    currentSpeed = speed;
    audio.playbackRate = speed;
    document.getElementById('speedLabel').textContent = `${speed}x`;
    document.querySelector('#speedModal .active')?.classList.remove('active');
    document.querySelector(`#speedModal [data-speed="${speed}"]`)?.classList.add('active');
    document.getElementById('speedModal').style.display = 'none';
}

// ============== المؤقت ==============
function setSleepTimer(minutes) {
    if (sleepTimer) clearTimeout(sleepTimer);
    if (minutes > 0) {
        sleepTimer = setTimeout(() => {
            audio.pause();
            isPlaying = false;
            updatePlayButtons();
        }, minutes * 60000);
        document.getElementById('timerLabel').textContent = `${minutes}د`;
    } else {
        document.getElementById('timerLabel').textContent = 'مؤقت';
    }
    document.getElementById('timerModal').style.display = 'none';
}

// ============== تكرار ==============
function cycleRepeat() {
    const modes = ['none', 'one', 'all'];
    const idx = modes.indexOf(repeatMode);
    repeatMode = modes[(idx + 1) % modes.length];
    const icons = {'none':'fa-redo', 'one':'fa-redo-alt', 'all':'fa-sync-alt'};
    document.getElementById('repeatBtn').innerHTML = `<i class="fas ${icons[repeatMode]}"></i>`;
}

audio.addEventListener('ended', () => {
    if (repeatMode === 'one') {
        audio.currentTime = 0;
        audio.play();
    } else if (repeatMode === 'all' || (repeatMode === 'none' && shuffle)) {
        playNext();
    } else {
        isPlaying = false;
        updatePlayButtons();
    }
});

// ============== التالي والسابق ==============
function playNext() {
    if (shuffle) {
        currentIndex = Math.floor(Math.random() * playlist.length);
    } else {
        currentIndex = (currentIndex + 1) % playlist.length;
    }
    playTrack(currentIndex);
}

// ============== المفضلة ==============
function toggleFavorite(index = currentIndex) {
    let favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
    if (favorites.includes(index)) {
        favorites = favorites.filter(i => i !== index);
    } else {
        favorites.push(index);
    }
    localStorage.setItem('favorites', JSON.stringify(favorites));
    updateFavoriteIcon(index);
}
function updateFavoriteIcon(index) {
    const favs = JSON.parse(localStorage.getItem('favorites') || '[]');
    const icon = favs.includes(index) ? 'fas fa-heart' : 'far fa-heart';
    document.getElementById('miniFavorite').innerHTML = `<i class="${icon}"></i>`;
    document.getElementById('fullFavoriteBtn').innerHTML = `<i class="${icon}"></i>`;
}

// ============== التحميل ==============
function downloadTrack() {
    const track = playlist[currentIndex];
    const a = document.createElement('a');
    a.href = track.src;
    a.download = `${track.title}.mp3`;
    a.click();
    // حفظ في المحلية
    let downloads = JSON.parse(localStorage.getItem('downloads') || '[]');
    if (!downloads.includes(currentIndex)) {
        downloads.push(currentIndex);
        localStorage.setItem('downloads', JSON.stringify(downloads));
    }
}

// ============== الوضع الليلي ==============
function toggleTheme() {
    document.body.classList.toggle('dark-mode');
    const isDark = document.body.classList.contains('dark-mode');
    localStorage.setItem('darkMode', isDark);
    document.querySelector('#themeToggle i').className = isDark ? 'fas fa-sun' : 'fas fa-moon';
}

// ============== أحداث الواجهة ==============
// ... ربط الأزرار بالوظائف، فتح/إغلاق القائمة، البحث، إلخ.

// بدء التطبيق
window.addEventListener('DOMContentLoaded', () => {
    loadPlaylist();
    // استعادة الوضع الليلي
    if (localStorage.getItem('darkMode') === 'true') {
        document.body.classList.add('dark-mode');
    }
    // ربط باقي الأحداث ...
    document.getElementById('playBtn').addEventListener('click', togglePlay);
    document.getElementById('miniPlayPause').addEventListener('click', togglePlay);
    document.getElementById('miniPlayer').addEventListener('click', showFullPlayer);
    document.getElementById('closeFullPlayer').addEventListener('click', hideFullPlayer);
    // ...
});