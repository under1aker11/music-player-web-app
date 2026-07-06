import { supabase } from './supabase.js';

const DEFAULT_COVER_URL = 'assets/music-player.png';
const DOWNLOAD_API_BASE_STORAGE_KEY = 'music-player-download-api-base-url';
const AUTH_REDIRECT_URL_STORAGE_KEY = 'music-player-auth-redirect-url';

function getDownloadApiBaseUrl() {
    const urlParams = new URLSearchParams(window.location.search);
    const paramValue = urlParams.get('api_base_url');

    if (paramValue) {
        const normalizedParamValue = paramValue.replace(/\/$/, '');
        window.localStorage.setItem(DOWNLOAD_API_BASE_STORAGE_KEY, normalizedParamValue);
        return normalizedParamValue;
    }

    const storedValue = window.localStorage.getItem(DOWNLOAD_API_BASE_STORAGE_KEY);
    if (storedValue) {
        return storedValue.replace(/\/$/, '');
    }

    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        return 'http://127.0.0.1:5001';
    }

    return `${window.location.origin}/api`;
}

function getAuthRedirectUrl() {
    const urlParams = new URLSearchParams(window.location.search);
    const paramValue = urlParams.get('site_url');

    if (paramValue) {
        const normalizedParamValue = paramValue.replace(/\/$/, '');
        window.localStorage.setItem(AUTH_REDIRECT_URL_STORAGE_KEY, normalizedParamValue);
        return normalizedParamValue;
    }

    const storedValue = window.localStorage.getItem(AUTH_REDIRECT_URL_STORAGE_KEY);
    if (storedValue) {
        return storedValue.replace(/\/$/, '');
    }

    return `${window.location.origin}${window.location.pathname}`.replace(/\/$/, '');
}

// State Management
const state = {
    user: null,
    currentSong: null,
    queue: [],
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    volume: 0.7,
    isSignUp: false,
    activeView: 'home',
    selectedPlaylistId: null,
    likedSongs: new Set(),
    songs: [],
    playlists: [],
    isShuffle: false,
    repeatMode: 'off', // 'off' | 'all' | 'one'
    viewMode: 'grid', // 'grid' | 'list'
    selectedSongs: new Set()
};

function getCoverUrl(coverUrl) {
    const value = typeof coverUrl === 'string' ? coverUrl.trim() : '';
    if (!value || value.includes('via.placeholder.com')) {
        return DEFAULT_COVER_URL;
    }
    return value;
}

function ensureNotificationContainer() {
    let container = document.getElementById('notification-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'notification-container';
        container.className = 'notification-container';
        document.body.appendChild(container);
    }
    return container;
}

function showNotification(message, type = 'info', duration = 4000) {
    const container = ensureNotificationContainer();
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    container.appendChild(notification);

    requestAnimationFrame(() => notification.classList.add('show'));

    window.setTimeout(() => {
        notification.classList.remove('show');
        window.setTimeout(() => notification.remove(), 200);
    }, duration);
}

// DOM Elements
const elements = {
    sidebar: document.querySelector('.sidebar'),
    sidebarToggle: document.getElementById('sidebar-toggle'),
    selectionBar: document.getElementById('selection-bar'),
    selectionCount: document.getElementById('selection-count'),
    addToPlaylistBtn: document.getElementById('add-to-playlist-btn'),
    deleteSelectedBtn: document.getElementById('delete-selected-btn'),
    loadingScreen: document.getElementById('loading-screen'),
    authScreen: document.getElementById('auth-screen'),
    mainLayout: document.getElementById('main-layout'),
    authForm: document.getElementById('auth-form'),
    authCard: document.querySelector('.auth-card'),
    authLogo: document.querySelector('.auth-logo'),
    authTitle: document.getElementById('auth-title'),
    authSubtitle: document.getElementById('auth-subtitle'),
    authSubmitBtn: document.getElementById('auth-submit-btn'),
    authToggleBtn: document.getElementById('auth-toggle-btn'),
    authToggleText: document.getElementById('auth-toggle-text'),
    authError: document.getElementById('auth-error'),
    confirmPasswordInput: document.getElementById('confirm-password'),
    confirmPasswordGroup: document.getElementById('confirm-password-group'),
    passwordStrengthContainer: document.getElementById('password-strength-container'),
    passwordStrengthFill: document.getElementById('password-strength-fill'),
    passwordStrengthText: document.getElementById('password-strength-text'),
    googleAuthBtn: document.getElementById('google-auth-btn'),
    emailConfirmationMessage: document.getElementById('email-confirmation-message'),
    confirmationEmail: document.getElementById('confirmation-email'),
    backToLoginBtn: document.getElementById('back-to-login-btn'),
    userEmail: document.getElementById('user-email'),
    logoutBtn: document.getElementById('logout-btn'),
    audioPlayer: document.getElementById('audio-player'),
    player: document.getElementById('player'),
    playBtn: document.getElementById('play-btn'),
    prevBtn: document.getElementById('prev-btn'),
    nextBtn: document.getElementById('next-btn'),
    shuffleBtn: document.getElementById('shuffle-btn'),
    repeatBtn: document.getElementById('repeat-btn'),
    seekSlider: document.getElementById('seek-slider'),
    volumeSlider: document.getElementById('volume-slider'),
    volumeBtn: document.getElementById('volume-btn'),
    currentTimeEl: document.getElementById('current-time'),
    durationEl: document.getElementById('duration'),
    playerCover: document.getElementById('player-cover'),
    playerTitle: document.getElementById('player-title'),
    playerArtist: document.getElementById('player-artist'),
    songsList: document.getElementById('songs-list'),
    searchInput: document.getElementById('search-input'),
    searchResults: document.getElementById('search-results'),
    playlistsGrid: document.getElementById('playlists-grid'),
    createPlaylistBtn: document.getElementById('create-playlist-btn'),
    createPlaylistForm: document.getElementById('create-playlist-form'),
    cancelCreateBtn: document.getElementById('cancel-create-btn'),
    likedSongsList: document.getElementById('liked-songs-list'),
    likedCount: document.getElementById('liked-count'),
    backToLibraryBtn: document.getElementById('back-to-library-btn'),
    playlistCover: document.getElementById('playlist-cover'),
    playlistTitle: document.getElementById('playlist-title'),
    playlistDescription: document.getElementById('playlist-description'),
    playlistSongCount: document.getElementById('playlist-song-count'),
    playlistSongsList: document.getElementById('playlist-songs-list'),
    // Albums
    albumsGrid: document.getElementById('albums-grid'),
    backToAlbumsBtn: document.getElementById('back-to-albums-btn'),
    albumCover: document.getElementById('album-cover'),
    albumTitle: document.getElementById('album-title'),
    albumArtist: document.getElementById('album-artist'),
    albumSongCount: document.getElementById('album-song-count'),
    albumSongsList: document.getElementById('album-songs-list'),
    // Upload elements
    uploadForm: document.getElementById('upload-form'),
    audioFileInput: document.getElementById('audio-file'),
    folderInput: document.getElementById('folder-input'),
    uploadFolderBtn: document.getElementById('upload-folder-btn'),
    audioUploadArea: document.getElementById('audio-upload-area'),
    audioFileInfo: document.getElementById('audio-file-info'),
    coverFileInput: document.getElementById('cover-file'),
    coverUploadArea: document.getElementById('cover-upload-area'),
    coverFileInfo: document.getElementById('cover-file-info'),
    coverPreview: document.getElementById('cover-preview'),
    songTitleInput: document.getElementById('song-title'),
    songArtistInput: document.getElementById('song-artist'),
    songAlbumInput: document.getElementById('song-album'),
    songDurationInput: document.getElementById('song-duration'),
    uploadProgress: document.getElementById('upload-progress'),
    progressBar: document.getElementById('progress-bar'),
    uploadStatus: document.getElementById('upload-status'),
    cancelUploadBtn: document.getElementById('cancel-upload-btn'),
    uploadSubmitBtn: document.getElementById('upload-submit-btn'),
    // Playlist Edit
    editPlaylistModal: document.getElementById('edit-playlist-modal'),
    editPlaylistForm: document.getElementById('edit-playlist-form'),
    editPlaylistName: document.getElementById('edit-playlist-name'),
    editPlaylistDesc: document.getElementById('edit-playlist-desc'),
    editPlaylistCoverArea: document.getElementById('edit-playlist-cover-area'),
    editPlaylistCoverFile: document.getElementById('edit-playlist-cover-file'),
    editPlaylistCoverUrl: document.getElementById('edit-playlist-cover-url'),
    editPlaylistCoverPreview: document.getElementById('edit-playlist-cover-preview'),
    savePlaylistEditBtn: document.getElementById('save-playlist-edit'),
    closeEditPlaylistBtn: document.getElementById('close-edit-playlist'),
    // Song Edit
    editSongModal: document.getElementById('edit-song-modal'),
    editSongForm: document.getElementById('edit-song-form'),
    editSongTitle: document.getElementById('edit-song-title'),
    editSongArtist: document.getElementById('edit-song-artist'),
    editSongAlbum: document.getElementById('edit-song-album'),
    editSongCoverArea: document.getElementById('edit-song-cover-area'),
    editSongCoverFile: document.getElementById('edit-song-cover-file'),
    editSongCoverUrl: document.getElementById('edit-song-cover-url'),
    editSongCoverPreview: document.getElementById('edit-song-cover-preview'),
    saveSongEditBtn: document.getElementById('save-song-edit'),
    closeEditSongBtn: document.getElementById('close-edit-song'),
    // Create Playlist Cover
    createPlaylistCoverArea: document.getElementById('create-playlist-cover-area'),
    createPlaylistCoverFile: document.getElementById('create-playlist-cover-file'),
    createPlaylistCoverPreview: document.getElementById('create-playlist-cover-preview'),
    // Select Playlist Modal
    selectPlaylistModal: document.getElementById('select-playlist-modal'),
    selectPlaylistList: document.getElementById('select-playlist-list'),
    closeSelectPlaylistBtn: document.getElementById('close-select-playlist'),
    // Playlist Delete
    playlistDeleteBtn: document.getElementById('playlist-delete-btn'),
    // Logout Modal
    logoutModal: document.getElementById('logout-modal'),
    closeLogoutModal: document.getElementById('close-logout-modal'),
    cancelLogoutBtn: document.getElementById('cancel-logout-btn'),
    confirmLogoutBtn: document.getElementById('confirm-logout-btn')
};

// Initialize App
async function init() {
    try {
        // Check authentication state
        const { data: { session } } = await supabase.auth.getSession();
        state.user = session?.user || null;

        // Hide loading screen
        elements.loadingScreen.classList.add('hidden');

        if (state.user) {
            showMainLayout();
        } else {
            showAuthScreen();
        }

        // Set up auth state listener
        supabase.auth.onAuthStateChange((event, session) => {
            state.user = session?.user || null;
            if (state.user) {
                showMainLayout();
            } else {
                showAuthScreen();
            }
        });

        // Initialize Lucide icons
        if (window.lucide) {
            lucide.createIcons();
        }

        setupEventListeners();
    } catch (error) {
        console.error('Initialization error:', error);
        elements.loadingScreen.innerHTML = `<div class="loading-text">Error loading app: ${error.message}<br>Please check your Supabase configuration and refresh.</div>`;
    }
}

// Show Auth Screen
function showAuthScreen() {
    elements.authScreen.classList.remove('hidden');
    elements.mainLayout.classList.add('hidden');
}

// Show Main Layout
async function showMainLayout() {
    elements.authScreen.classList.add('hidden');
    elements.mainLayout.classList.remove('hidden');
    
    // Display user email
    if (state.user?.email) {
        elements.userEmail.textContent = state.user.email;
    }

    // Test database connectivity
    await testDatabaseConnection();

    // Load initial data
    await loadSongs();
    await loadLikedSongs();
    await loadPlaylists();
    
    // Refresh icons
    if (window.lucide) {
        lucide.createIcons();
    }
}

// Test database connection and table access
async function testDatabaseConnection() {
    try {
        console.log('Testing database connection...');
        
        // Test songs table (should be readable by all authenticated users)
        const { data: songsTest, error: songsError } = await supabase
            .from('songs')
            .select('id')
            .limit(1);
        
        if (songsError) {
            console.error('Songs table access error:', songsError);
            console.warn('⚠️ Cannot access songs table. Make sure the database schema is set up correctly.');
        } else {
            console.log('✅ Songs table accessible');
        }
        
        // Test playlists table (should be readable by user)
        const { data: playlistsTest, error: playlistsError } = await supabase
            .from('playlists')
            .select('id')
            .eq('user_id', state.user.id)
            .limit(1);
        
        if (playlistsError) {
            console.error('Playlists table access error:', playlistsError);
            console.warn('⚠️ Cannot access playlists table. Make sure RLS policies are configured correctly.');
        } else {
            console.log('✅ Playlists table accessible');
        }
        
        // Test insert permission on playlists
        const testPlaylistName = '__test_connection__';
        const { data: insertTest, error: insertError } = await supabase
            .from('playlists')
            .insert({
                user_id: state.user.id,
                name: testPlaylistName,
                description: 'Test playlist for connection verification',
                cover_url: ''
            })
            .select();
        
        if (insertError) {
            console.error('Playlists insert permission error:', insertError);
            console.warn('⚠️ Cannot create playlists. Check RLS INSERT policy.');
            showNotification('Playlist creation may not work. Database permissions issue detected.', 'warning', 7000);
        } else {
            console.log('✅ Playlist insert permission verified');
            // Clean up test playlist
            if (insertTest && insertTest[0]) {
                await supabase
                    .from('playlists')
                    .delete()
                    .eq('id', insertTest[0].id);
            }
        }
        
    } catch (error) {
        console.error('Database connection test failed:', error);
    }
}

// Setup Event Listeners
function setupEventListeners() {
    // Auth form
    elements.authForm.addEventListener('submit', handleAuthSubmit);
    elements.authToggleBtn.addEventListener('click', toggleAuthMode);
    
    // Password Strength & Validation
    document.getElementById('password').addEventListener('input', checkPasswordStrength);
    elements.confirmPasswordInput?.addEventListener('input', validatePasswordMatch);
    
    // Google Auth
    elements.googleAuthBtn?.addEventListener('click', handleGoogleAuth);
    
    // Email Confirmation
    elements.backToLoginBtn?.addEventListener('click', () => {
        elements.emailConfirmationMessage.classList.add('hidden');
        elements.authForm.classList.remove('hidden');
        elements.authTitle.classList.remove('hidden');
        elements.authSubtitle.classList.remove('hidden');
        elements.authLogo.classList.remove('hidden');
        toggleAuthMode(); // Switch back to sign in
    });

    elements.logoutBtn.addEventListener('click', () => elements.logoutModal.classList.remove('hidden'));
    
    // Logout Modal
    elements.closeLogoutModal?.addEventListener('click', () => elements.logoutModal.classList.add('hidden'));
    elements.cancelLogoutBtn?.addEventListener('click', () => elements.logoutModal.classList.add('hidden'));
    elements.confirmLogoutBtn?.addEventListener('click', handleLogout);

    // Sidebar Toggle
    elements.sidebarToggle?.addEventListener('click', toggleSidebar);

    // Selection Bar Actions
    elements.deleteSelectedBtn?.addEventListener('click', deleteSelectedSongs);
    elements.addToPlaylistBtn?.addEventListener('click', () => {
        const songIds = Array.from(state.selectedSongs);
        if (songIds.length > 0) {
            openSelectPlaylistModal(songIds);
        }
    });

    // Navigation
    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const view = e.currentTarget.dataset.view;
            if (view) {
                switchView(view);
            }
        });
    });

    // Audio player events
    elements.audioPlayer.addEventListener('timeupdate', updatePlayerTime);
    elements.audioPlayer.addEventListener('loadedmetadata', updateDuration);
    elements.audioPlayer.addEventListener('ended', playNext);
    elements.audioPlayer.volume = state.volume;

    // Player controls
    elements.playBtn.addEventListener('click', togglePlay);
    elements.prevBtn.addEventListener('click', playPrevious);
    elements.nextBtn.addEventListener('click', playNext);
    if (elements.shuffleBtn) elements.shuffleBtn.addEventListener('click', toggleShuffle);
    if (elements.repeatBtn) elements.repeatBtn.addEventListener('click', cycleRepeatMode);
    elements.seekSlider.addEventListener('input', seek);
    elements.volumeSlider.addEventListener('input', changeVolume);
    elements.volumeBtn.addEventListener('click', toggleMute);

    // Search
    elements.searchInput.addEventListener('input', handleSearch);
    // View mode toggles
    const viewGrid = document.getElementById('view-grid');
    const viewList = document.getElementById('view-list');
    viewGrid?.addEventListener('click', () => { state.viewMode = 'grid'; renderSongs(state.songs); });
    viewList?.addEventListener('click', () => { state.viewMode = 'list'; renderSongs(state.songs); });

    // Library
    elements.createPlaylistBtn.addEventListener('click', () => switchView('create-playlist'));
    elements.createPlaylistForm.addEventListener('submit', handleCreatePlaylist);
    elements.cancelCreateBtn.addEventListener('click', () => switchView('library'));
    elements.backToLibraryBtn.addEventListener('click', () => switchView('library'));
    elements.backToAlbumsBtn?.addEventListener('click', () => switchView('albums'));
    // Add songs to playlist
    const addBtn = document.getElementById('playlist-add-btn');
    const modal = document.getElementById('add-songs-modal');
    const closeModal = document.getElementById('close-add-songs');
    const confirmAdd = document.getElementById('confirm-add-songs');
    addBtn?.addEventListener('click', openAddSongsModal);
    closeModal?.addEventListener('click', () => modal.classList.add('hidden'));
    confirmAdd?.addEventListener('click', confirmAddSongsToPlaylist);

    // Upload
    setupUploadListeners();

    // Playlist Edit
    document.getElementById('playlist-edit-btn')?.addEventListener('click', openEditPlaylistModal);
    elements.closeEditPlaylistBtn?.addEventListener('click', () => elements.editPlaylistModal.classList.add('hidden'));
    elements.savePlaylistEditBtn?.addEventListener('click', savePlaylistEdit);
    
    // Playlist Edit Cover Drag & Drop
    setupDragDrop(elements.editPlaylistCoverArea, elements.editPlaylistCoverFile, handleEditPlaylistCoverSelect);
    elements.editPlaylistCoverArea?.addEventListener('click', () => elements.editPlaylistCoverFile.click());
    elements.editPlaylistCoverFile?.addEventListener('change', handleEditPlaylistCoverSelect);

    // Song Edit
    elements.closeEditSongBtn?.addEventListener('click', () => elements.editSongModal.classList.add('hidden'));
    elements.saveSongEditBtn?.addEventListener('click', saveSongEdit);
    
    // Song Edit Cover Drag & Drop
    setupDragDrop(elements.editSongCoverArea, elements.editSongCoverFile, handleEditSongCoverSelect);
    elements.editSongCoverArea?.addEventListener('click', () => elements.editSongCoverFile.click());
    elements.editSongCoverFile?.addEventListener('change', handleEditSongCoverSelect);

    // Create Playlist Cover Drag & Drop
    setupDragDrop(elements.createPlaylistCoverArea, elements.createPlaylistCoverFile, handleCreatePlaylistCoverSelect);
    elements.createPlaylistCoverArea?.addEventListener('click', () => elements.createPlaylistCoverFile.click());
    elements.createPlaylistCoverFile?.addEventListener('change', handleCreatePlaylistCoverSelect);

    // Select Playlist Modal
    elements.closeSelectPlaylistBtn?.addEventListener('click', () => elements.selectPlaylistModal.classList.add('hidden'));

    // Playlist Delete
    elements.playlistDeleteBtn?.addEventListener('click', deletePlaylist);
}

function setupDragDrop(area, input, handler) {
    if (!area) return;
    area.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
        area.classList.add('drag-over');
    });
    area.addEventListener('dragleave', (e) => {
        e.preventDefault();
        e.stopPropagation();
        area.classList.remove('drag-over');
    });
    area.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        area.classList.remove('drag-over');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            input.files = files;
            handler({ target: { files } });
        }
    });
}

// Auth Functions
async function handleAuthSubmit(e) {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    elements.authError.classList.add('hidden');
    elements.authSubmitBtn.disabled = true;
    elements.authSubmitBtn.textContent = 'Loading...';

    try {
        let error;
        if (state.isSignUp) {
            // Validate Password Match
            const confirmPassword = elements.confirmPasswordInput.value;
            if (password !== confirmPassword) {
                throw new Error("Passwords do not match");
            }

            // Validate Password Strength
            const strength = calculatePasswordStrength(password);
            if (strength.score < 3) { // Require at least medium strength
                throw new Error("Password is too weak. Please meet the requirements.");
            }

            const result = await supabase.auth.signUp({ 
                email, 
                password,
                options: {
                    emailRedirectTo: getAuthRedirectUrl()
                }
            });
            error = result.error;
            
            if (!error && result.data.user && !result.data.session) {
                // Email confirmation required
                showEmailConfirmation(email);
                showNotification('Confirmation email sent. Check your inbox for the link.', 'success', 7000);
                return;
            }
        } else {
            if (password) {
                const result = await supabase.auth.signInWithPassword({ email, password });
                error = result.error;
            } else {
                const result = await supabase.auth.signInWithOtp({
                    email,
                    options: {
                        emailRedirectTo: getAuthRedirectUrl()
                    }
                });
                error = result.error;

                if (!error) {
                    showEmailConfirmation(email);
                    showNotification('Magic link sent. Check your inbox to sign in.', 'success', 7000);
                    return;
                }
            }
        }

        if (error) {
            elements.authError.textContent = error.message;
            elements.authError.classList.remove('hidden');
        }
    } catch (error) {
        elements.authError.textContent = error.message || 'An error occurred. Please try again.';
        elements.authError.classList.remove('hidden');
    } finally {
        elements.authSubmitBtn.disabled = false;
        elements.authSubmitBtn.textContent = state.isSignUp ? 'Sign Up' : 'Sign In';
    }
}

async function handleGoogleAuth() {
    try {
        const { data, error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: getAuthRedirectUrl()
            }
        });
        if (error) throw error;
    } catch (error) {
        console.error('Google Auth Error:', error);
        elements.authError.textContent = error.message;
        elements.authError.classList.remove('hidden');
    }
}

function showEmailConfirmation(email) {
    elements.authForm.classList.add('hidden');
    elements.authTitle.classList.add('hidden');
    elements.authSubtitle.classList.add('hidden');
    elements.authLogo.classList.add('hidden');
    document.querySelector('.auth-toggle').classList.add('hidden');
    document.querySelector('.auth-separator').classList.add('hidden');
    elements.googleAuthBtn.classList.add('hidden');
    
    elements.confirmationEmail.textContent = email;
    elements.emailConfirmationMessage.classList.remove('hidden');
}

function toggleAuthMode() {
    state.isSignUp = !state.isSignUp;
    
    // Reset form
    elements.authForm.reset();
    elements.authError.classList.add('hidden');
    resetPasswordStrength();
    
    if (state.isSignUp) {
        elements.authTitle.textContent = 'Create Account';
        elements.authSubtitle.textContent = 'Sign up to start listening';
        elements.authSubmitBtn.textContent = 'Sign Up';
        elements.authToggleText.textContent = 'Already have an account?';
        elements.authToggleBtn.textContent = 'Sign In';
        
        elements.confirmPasswordGroup.classList.remove('hidden');
        elements.confirmPasswordInput.required = true;
        elements.passwordStrengthContainer.classList.remove('hidden');
        document.getElementById('password').required = true;
    } else {
        elements.authTitle.textContent = 'Welcome Back';
        elements.authSubtitle.textContent = 'Sign in to continue listening';
        elements.authSubmitBtn.textContent = 'Sign In';
        elements.authToggleText.textContent = "Don't have an account?";
        elements.authToggleBtn.textContent = 'Sign Up';
        
        elements.confirmPasswordGroup.classList.add('hidden');
        elements.confirmPasswordInput.required = false;
        elements.passwordStrengthContainer.classList.add('hidden');
        document.getElementById('password').required = false;
    }
}

function calculatePasswordStrength(password) {
    let score = 0;
    let feedback = [];

    if (password.length >= 8) score++;
    else feedback.push("At least 8 characters");

    if (/[A-Z]/.test(password)) score++;
    else feedback.push("Uppercase letter");

    if (/[0-9]/.test(password)) score++;
    else feedback.push("Number");

    if (/[^A-Za-z0-9]/.test(password)) score++;
    else feedback.push("Special character");

    return { score, feedback };
}

function checkPasswordStrength(e) {
    const password = e.target.value;
    if (!password) {
        resetPasswordStrength();
        return;
    }

    const { score, feedback } = calculatePasswordStrength(password);
    
    // Update UI
    elements.passwordStrengthFill.className = 'password-strength-fill';
    
    if (score <= 1) {
        elements.passwordStrengthFill.classList.add('strength-weak');
        elements.passwordStrengthFill.style.width = '33%';
        elements.passwordStrengthText.textContent = 'Weak - ' + feedback.join(', ');
        elements.passwordStrengthText.style.color = '#ef4444';
    } else if (score <= 3) {
        elements.passwordStrengthFill.classList.add('strength-medium');
        elements.passwordStrengthFill.style.width = '66%';
        elements.passwordStrengthText.textContent = 'Medium - ' + feedback.join(', ');
        elements.passwordStrengthText.style.color = '#eab308';
    } else {
        elements.passwordStrengthFill.classList.add('strength-strong');
        elements.passwordStrengthFill.style.width = '100%';
        elements.passwordStrengthText.textContent = 'Strong password';
        elements.passwordStrengthText.style.color = '#22c55e';
    }
}

function resetPasswordStrength() {
    elements.passwordStrengthFill.style.width = '0';
    elements.passwordStrengthText.textContent = '';
}

function validatePasswordMatch() {
    const password = document.getElementById('password').value;
    const confirmPassword = elements.confirmPasswordInput.value;
    
    if (confirmPassword && password !== confirmPassword) {
        elements.confirmPasswordInput.style.borderColor = '#ef4444';
    } else {
        elements.confirmPasswordInput.style.borderColor = '';
    }
}

async function handleLogout() {
    elements.logoutModal.classList.add('hidden');
    await supabase.auth.signOut();
}

// Navigation Functions
function switchView(view) {
    state.activeView = view;
    
    // Update nav items
    document.querySelectorAll('.nav-item').forEach(item => {
        if (item.dataset.view === view) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
    
    // Update views
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    
    const viewMap = {
        'home': 'home-view',
        'search': 'search-view',
        'library': 'library-view',
        'liked': 'liked-view',
        'playlist-view': 'playlist-view',
        'create-playlist': 'create-playlist-view',
        'upload': 'upload-view',
        'albums': 'albums-view',
        'album-details': 'album-details-view'
    };
    
    const viewId = viewMap[view];
    if (viewId) {
        document.getElementById(viewId).classList.add('active');
    }
    
    // Load view-specific data
    if (view === 'liked') {
        loadLikedSongsView();
    } else if (view === 'library') {
        loadPlaylists();
    } else if (view === 'albums') {
        loadAlbums();
    } else if (view === 'home') {
        loadSongs();
    }
    
    // Refresh icons
    if (window.lucide) {
        lucide.createIcons();
    }
}

// Data Loading Functions
async function loadSongs() {
    try {
        const { data, error } = await supabase
            .from('songs')
            .select('*')
            .eq('uploaded_by', state.user.id)
            .order('created_at', { ascending: false });

        if (error) throw error;
        
        state.songs = data || [];
        renderSongs(state.songs);
    } catch (error) {
        console.error('Error loading songs:', error);
        elements.songsList.innerHTML = `<p style="color: #ef4444;">Error loading songs: ${error.message}</p>`;
    }
}

async function loadLikedSongs() {
    if (!state.user) return;
    
    try {
        const { data, error } = await supabase
            .from('user_library')
            .select('song_id')
            .eq('user_id', state.user.id);

        if (error) throw error;
        
        state.likedSongs = new Set(data?.map(item => item.song_id) || []);
    } catch (error) {
        console.error('Error loading liked songs:', error);
        // Non-critical error, just log it
    }
}

async function loadPlaylists() {
    if (!state.user) return;
    
    try {
        const { data, error } = await supabase
            .from('playlists')
            .select('*')
            .eq('user_id', state.user.id)
            .order('created_at', { ascending: false });

        if (error) throw error;
        
        state.playlists = data || [];
        renderPlaylists();
    } catch (error) {
        console.error('Error loading playlists:', error);
        elements.playlistsGrid.innerHTML = `<p style="color: #ef4444;">Error loading playlists: ${error.message}<br><small>Check console for details.</small></p>`;
    }
}

async function loadAlbums() {
    // Group songs by album
    const albums = {};
    state.songs.forEach(song => {
        const albumName = song.album || 'Unknown Album';
        if (!albums[albumName]) {
            albums[albumName] = {
                name: albumName,
                artist: song.artist,
                cover_url: song.cover_url,
                songs: []
            };
        }
        albums[albumName].songs.push(song);
    });
    
    renderAlbums(Object.values(albums));
}

function renderAlbums(albums) {
    elements.albumsGrid.innerHTML = '';
    
    if (albums.length === 0) {
        elements.albumsGrid.innerHTML = '<p style="color: #94a3b8;">No albums found.</p>';
        return;
    }
    
    albums.forEach(album => {
        const card = document.createElement('div');
        card.className = 'playlist-card';
        card.innerHTML = `
            <img src="${getCoverUrl(album.cover_url)}" alt="${album.name}" class="playlist-card-cover">
            <div class="playlist-card-name">${album.name}</div>
            <div class="playlist-card-count">${album.songs.length} songs</div>
        `;
        
        card.addEventListener('click', () => loadAlbumDetails(album));
        elements.albumsGrid.appendChild(card);
    });
    
    if (window.lucide) {
        lucide.createIcons();
    }
}

function loadAlbumDetails(album) {
    elements.albumCover.src = getCoverUrl(album.cover_url);
    elements.albumTitle.textContent = album.name;
    elements.albumArtist.textContent = album.artist;
    elements.albumSongCount.textContent = `${album.songs.length} songs`;
    
    renderSongsTable(album.songs, elements.albumSongsList);
    switchView('album-details');
}

async function loadLikedSongsView() {
    if (!state.user) return;
    
    try {
        const { data, error } = await supabase
            .from('user_library')
            .select('song_id, songs(*)')
            .eq('user_id', state.user.id);

        if (error) throw error;
        
        const likedSongs = data?.map(item => item.songs).filter(Boolean) || [];
        elements.likedCount.textContent = `${likedSongs.length} songs`;
        renderSongsTable(likedSongs, elements.likedSongsList);
    } catch (error) {
        console.error('Error loading liked songs view:', error);
    }
}

async function loadPlaylist(playlistId) {
    try {
        const { data: playlist, error: playlistError } = await supabase
            .from('playlists')
            .select('*')
            .eq('id', playlistId)
            .single();

        if (playlistError) throw playlistError;

        const { data: playlistSongs, error: songsError } = await supabase
            .from('playlist_songs')
            .select('*, songs(*)')
            .eq('playlist_id', playlistId)
            .order('position', { ascending: true });

        if (songsError) throw songsError;

        elements.playlistCover.src = getCoverUrl(playlist.cover_url);
        elements.playlistTitle.textContent = playlist.name;
        elements.playlistDescription.textContent = playlist.description || '';
        elements.playlistSongCount.textContent = `${playlistSongs.length} songs`;

        const songs = playlistSongs?.map(item => item.songs).filter(Boolean) || [];
        renderSongsTable(songs, elements.playlistSongsList);
        
        state.selectedPlaylistId = playlistId;
        switchView('playlist-view');
        // Refresh icons for added button
        if (window.lucide) lucide.createIcons();
    } catch (error) {
        console.error('Error loading playlist:', error);
    }
}
// Add Songs Modal Logic
function openAddSongsModal() {
    const modal = document.getElementById('add-songs-modal');
    const list = document.getElementById('add-songs-list');
    if (!modal || !list) return;
    list.innerHTML = '';
    // Render all songs with checkboxes
    (state.songs || []).forEach(song => {
        const item = document.createElement('div');
        item.className = 'modal-item';
        item.innerHTML = `
            <input type="checkbox" class="add-song-checkbox" value="${song.id}">
            <img src="${getCoverUrl(song.cover_url)}" alt="${song.title}" style="width:32px;height:32px;border-radius:4px;object-fit:cover;">
            <div style="flex:1;min-width:0;">
                <div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${song.title}</div>
                <div style="color:#94a3b8;font-size:0.875rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${song.artist}</div>
            </div>
            <div style="color:#94a3b8;font-size:0.875rem;">${formatDuration(song.duration)}</div>
        `;
        list.appendChild(item);
    });
    modal.classList.remove('hidden');
}

async function confirmAddSongsToPlaylist() {
    const modal = document.getElementById('add-songs-modal');
    const checkboxes = Array.from(document.querySelectorAll('.add-song-checkbox'));
    // Keep song IDs as strings (UUIDs), do not parse to int
    const selected = checkboxes.filter(cb => cb.checked).map(cb => cb.value);
    if (!state.selectedPlaylistId) {
        showNotification('No playlist selected.', 'warning');
        return;
    }
    if (selected.length === 0) {
        showNotification('Select at least one song.', 'warning');
        return;
    }
    try {
        // Determine starting position based on current playlist length
        let startPos = 0;
        const { data: existing, error: existingErr } = await supabase
            .from('playlist_songs')
            .select('position')
            .eq('playlist_id', state.selectedPlaylistId)
            .order('position', { ascending: false })
            .limit(1);
        if (!existingErr && existing && existing.length > 0) {
            startPos = (existing[0].position ?? -1) + 1;
        }

        const rows = selected.map((songId, idx) => ({
            playlist_id: state.selectedPlaylistId,
            song_id: songId,
            position: startPos + idx
        }));
        const { error } = await supabase.from('playlist_songs').insert(rows);
        if (error) throw error;
        modal.classList.add('hidden');
        await loadPlaylist(state.selectedPlaylistId);
        showNotification(`Added ${selected.length} song(s) to the playlist.`, 'success');
    } catch (err) {
        console.error('Error adding songs:', err);
        showNotification(`Failed to add songs: ${err.message}`, 'error', 6000);
    }
}

// Render Functions
function renderSongs(songs) {
    elements.songsList.innerHTML = '';
    if (songs.length === 0) {
        elements.songsList.innerHTML = '<p style="color: #94a3b8;">No songs available.</p>';
        return;
    }
    if (state.viewMode === 'list') {
        // Switch container to table mode
        elements.songsList.classList.remove('songs-grid');
        elements.songsList.classList.add('table-container');
        // render as table in songsList
        renderSongsTable(songs, elements.songsList);
        return;
    }
    
    // Switch container to grid mode
    elements.songsList.classList.remove('table-container');
    elements.songsList.classList.add('songs-grid');

    // default grid cards
    songs.forEach(song => {
        const isLiked = state.likedSongs.has(song.id);
        const songCard = document.createElement('div');
        songCard.className = 'song-card';
        songCard.innerHTML = `
            <img src="${getCoverUrl(song.cover_url)}" alt="${song.title}" class="song-cover">
            <div class="song-info">
                <div class="song-title">${song.title}</div>
                <div class="song-artist">${song.artist}</div>
            </div>
            <div class="song-actions">
                <button class="btn-play-song" data-song-id="${song.id}">
                    <i data-lucide="play" width="16" height="16"></i>
                    Play
                </button>
                <button class="btn-add-playlist" data-song-id="${song.id}" title="Add to Playlist">
                    <i data-lucide="plus-circle" width="20" height="20"></i>
                </button>
                <button class="btn-like ${isLiked ? 'liked' : ''}" data-song-id="${song.id}">
                    <i data-lucide="heart" width="20" height="20"></i>
                </button>
            </div>
        `;
        songCard.querySelector('.btn-play-song').addEventListener('click', () => playSong(song, songs));
        songCard.querySelector('.btn-add-playlist').addEventListener('click', (e) => {
            e.stopPropagation();
            openSelectPlaylistModal(song.id);
        });
        songCard.querySelector('.btn-like').addEventListener('click', (e) => toggleLike(song.id, e.currentTarget));
        elements.songsList.appendChild(songCard);
    });
    if (window.lucide) {
        lucide.createIcons();
    }
}

function renderSongsTable(songs, container) {
    container.innerHTML = '';
    
    if (songs.length === 0) {
        container.innerHTML = '<p style="color: #94a3b8; padding: 2rem;">No songs in this collection.</p>';
        return;
    }
    
    const table = document.createElement('table');
    table.className = 'songs-table';
    table.innerHTML = `
        <thead>
            <tr>
                <th style="width: 40px;"><input type="checkbox" id="select-all-songs" class="song-checkbox"></th>
                <th>#</th>
                <th></th>
                <th>Title</th>
                <th></th>
                <th>Album</th>
                <th>Duration</th>
            </tr>
        </thead>
        <tbody></tbody>
    `;
    
    // Handle Select All
    const selectAllCheckbox = table.querySelector('#select-all-songs');
    selectAllCheckbox.addEventListener('change', (e) => toggleSelectAll(e.target.checked, songs));
    
    const tbody = table.querySelector('tbody');
    songs.forEach((song, index) => {
        const isLiked = state.likedSongs.has(song.id);
        const isCurrent = state.currentSong && state.currentSong.id === song.id;
        const isPlaying = isCurrent && state.isPlaying;
        const isSelected = state.selectedSongs.has(song.id);
        
        const row = document.createElement('tr');
        if (isSelected) row.classList.add('selected');
        
        let indexHtml = index + 1;
        if (isPlaying) {
            indexHtml = `
                <div class="playing-indicator">
                    <div class="playing-bar"></div>
                    <div class="playing-bar"></div>
                    <div class="playing-bar"></div>
                </div>`;
        } else if (isCurrent) {
            indexHtml = `<span style="color: #10b981;">${index + 1}</span>`;
        }

        row.innerHTML = `
            <td><input type="checkbox" class="song-checkbox select-song" data-song-id="${song.id}" ${isSelected ? 'checked' : ''}></td>
            <td>${indexHtml}</td>
            <td>
                <button class="btn-icon btn-table-play" data-song-id="${song.id}">
                    <i data-lucide="${isPlaying ? 'pause' : 'play'}" width="20" height="20"></i>
                </button>
            </td>
            <td>
                <div class="table-song-info">
                    <img src="${getCoverUrl(song.cover_url)}" alt="${song.title}" class="table-song-cover">
                    <div class="table-song-details">
                        <div class="table-song-title" ${isCurrent ? 'style="color: #10b981;"' : ''}>${song.title}</div>
                        <div class="table-song-artist">${song.artist}</div>
                    </div>
                </div>
            </td>
            <td>
                <div class="table-actions">
                    <button class="btn-icon btn-edit-song" data-song-id="${song.id}" title="Edit">
                        <i data-lucide="edit-2" width="16" height="16"></i>
                    </button>
                    <button class="btn-icon btn-add-playlist" data-song-id="${song.id}" title="Add to Playlist">
                        <i data-lucide="plus-circle" width="16" height="16"></i>
                    </button>
                    <button class="btn-icon btn-like ${isLiked ? 'liked' : ''}" data-song-id="${song.id}" title="Like">
                        <i data-lucide="heart" width="20" height="20"></i>
                    </button>
                    <button class="btn-icon btn-delete-song" data-song-id="${song.id}" title="Delete">
                        <i data-lucide="trash-2" width="16" height="16"></i>
                    </button>
                </div>
            </td>
            <td>${song.album}</td>
            <td>${formatDuration(song.duration)}</td>
        `;
        
        // Checkbox listener
        row.querySelector('.select-song').addEventListener('change', (e) => toggleSongSelection(song.id, e.target.checked));

        row.querySelector('.btn-table-play').addEventListener('click', () => {
            if (isCurrent) {
                togglePlay();
            } else {
                playSong(song, songs);
            }
        });
        row.querySelector('.btn-edit-song').addEventListener('click', (e) => {
            e.stopPropagation();
            openEditSongModal(song);
        });
        row.querySelector('.btn-add-playlist').addEventListener('click', (e) => {
            e.stopPropagation();
            openSelectPlaylistModal(song.id);
        });
        row.querySelector('.btn-like').addEventListener('click', (e) => toggleLike(song.id, e.currentTarget));
        row.querySelector('.btn-delete-song').addEventListener('click', (e) => {
            e.stopPropagation();
            deleteSong(song);
        });
        
        tbody.appendChild(row);
    });
    
    container.appendChild(table);
    
    if (window.lucide) {
        lucide.createIcons();
    }
}

function renderPlaylists() {
    elements.playlistsGrid.innerHTML = '';
    
    if (state.playlists.length === 0) {
        elements.playlistsGrid.innerHTML = '<p style="color: #94a3b8;">No playlists yet. Create your first playlist!</p>';
        return;
    }
    
    state.playlists.forEach(playlist => {
        const card = document.createElement('div');
        card.className = 'playlist-card';
        card.innerHTML = `
            <img src="${getCoverUrl(playlist.cover_url)}" alt="${playlist.name}" class="playlist-card-cover">
            <div class="playlist-card-name">${playlist.name}</div>
            <div class="playlist-card-count">Playlist</div>
        `;
        
        card.addEventListener('click', () => loadPlaylist(playlist.id));
        elements.playlistsGrid.appendChild(card);
    });
    
    if (window.lucide) {
        lucide.createIcons();
    }
}

// Music Player Functions
function playSong(song, queue = []) {
    state.currentSong = song;
    state.queue = queue.length > 0 ? queue : [song];
    
    elements.audioPlayer.src = song.audio_url;
    elements.audioPlayer.play();
    state.isPlaying = true;
    
    updatePlayerUI();
    elements.player.classList.remove('hidden');
    
    if (state.viewMode === 'list') {
        renderSongs(state.songs);
    }
}

function togglePlay() {
    if (!state.currentSong) return;
    
    if (state.isPlaying) {
        elements.audioPlayer.pause();
        state.isPlaying = false;
    } else {
        elements.audioPlayer.play();
        state.isPlaying = true;
    }
    
    updatePlayButton();
    if (state.viewMode === 'list') {
        renderSongs(state.songs);
    }
}

function playNext() {
    if (!state.currentSong || state.queue.length === 0) return;
    const currentIndex = state.queue.findIndex(s => s.id === state.currentSong.id);
    let nextIndex = currentIndex + 1;
    if (state.repeatMode === 'one') {
        nextIndex = currentIndex;
    } else if (nextIndex >= state.queue.length) {
        if (state.repeatMode === 'all') nextIndex = 0; else return;
    }
    if (state.isShuffle && state.queue.length > 1) {
        do {
            nextIndex = Math.floor(Math.random() * state.queue.length);
        } while (nextIndex === currentIndex);
    }
    playSong(state.queue[nextIndex], state.queue);
}

function playPrevious() {
    if (!state.currentSong || state.queue.length === 0) return;
    const currentIndex = state.queue.findIndex(s => s.id === state.currentSong.id);
    let prevIndex = currentIndex - 1;
    if (state.repeatMode === 'one') {
        prevIndex = currentIndex;
    } else if (prevIndex < 0) {
        if (state.repeatMode === 'all') prevIndex = state.queue.length - 1; else return;
    }
    if (state.isShuffle && state.queue.length > 1) {
        do {
            prevIndex = Math.floor(Math.random() * state.queue.length);
        } while (prevIndex === currentIndex);
    }
    playSong(state.queue[prevIndex], state.queue);
}

function seek(e) {
    elements.audioPlayer.currentTime = e.target.value;
}

function changeVolume(e) {
    const volume = e.target.value / 100;
    elements.audioPlayer.volume = volume;
    state.volume = volume;
    updateVolumeIcon();
}

function toggleMute() {
    if (elements.audioPlayer.volume > 0) {
        elements.audioPlayer.volume = 0;
        elements.volumeSlider.value = 0;
    } else {
        elements.audioPlayer.volume = 0.7;
        elements.volumeSlider.value = 70;
    }
    updateVolumeIcon();
}

function updatePlayerTime() {
    state.currentTime = elements.audioPlayer.currentTime;
    elements.currentTimeEl.textContent = formatTime(state.currentTime);
    // Ensure seek slider is visible and reflects progress
    if (elements.seekSlider) {
        elements.seekSlider.min = 0;
        elements.seekSlider.value = state.currentTime || 0;
        if (elements.player) elements.player.classList.remove('hidden');
    }
}

function updateDuration() {
    state.duration = elements.audioPlayer.duration;
    elements.durationEl.textContent = formatTime(state.duration);
    if (elements.seekSlider) {
        elements.seekSlider.max = state.duration || 0;
    }
}

// Shuffle & Repeat
function toggleShuffle() {
    state.isShuffle = !state.isShuffle;
    if (elements.shuffleBtn) elements.shuffleBtn.classList.toggle('active', state.isShuffle);
}

function cycleRepeatMode() {
    const order = ['off', 'all', 'one'];
    const idx = order.indexOf(state.repeatMode || 'off');
    state.repeatMode = order[(idx + 1) % order.length];
    updateRepeatIcon();
}

function updateRepeatIcon() {
    if (!elements.repeatBtn) return;
    
    if (state.repeatMode === 'one') {
        elements.repeatBtn.innerHTML = '<i data-lucide="repeat-1"></i>';
    } else {
        elements.repeatBtn.innerHTML = '<i data-lucide="repeat"></i>';
    }
    
    if (window.lucide) {
        lucide.createIcons({
            root: elements.repeatBtn
        });
    }
    elements.repeatBtn.classList.toggle('active', state.repeatMode !== 'off');
}

function updatePlayerUI() {
    if (!state.currentSong) return;
    
    elements.playerCover.src = getCoverUrl(state.currentSong.cover_url);
    elements.playerTitle.textContent = state.currentSong.title;
    elements.playerArtist.textContent = state.currentSong.artist;
    updatePlayButton();
}

function updatePlayButton() {
    if (state.isPlaying) {
        elements.playBtn.innerHTML = '<i data-lucide="pause" fill="currentColor"></i>';
    } else {
        elements.playBtn.innerHTML = '<i data-lucide="play" fill="currentColor"></i>';
    }
    if (window.lucide) {
        lucide.createIcons({
            root: elements.playBtn
        });
    }
}

function updateVolumeIcon() {
    const icon = elements.volumeBtn.querySelector('i');
    if (elements.audioPlayer.volume === 0) {
        icon.setAttribute('data-lucide', 'volume-x');
    } else {
        icon.setAttribute('data-lucide', 'volume-2');
    }
    if (window.lucide) {
        lucide.createIcons();
    }
}

// Like/Unlike Functions
async function toggleLike(songId, button) {
    if (!state.user) return;
    
    try {
        if (state.likedSongs.has(songId)) {
            await supabase
                .from('user_library')
                .delete()
                .eq('user_id', state.user.id)
                .eq('song_id', songId);
            
            state.likedSongs.delete(songId);
            button.classList.remove('liked');
        } else {
            await supabase
                .from('user_library')
                .insert({ user_id: state.user.id, song_id: songId });
            
            state.likedSongs.add(songId);
            button.classList.add('liked');
        }
        
        // Refresh liked view if active
        if (state.activeView === 'liked') {
            loadLikedSongsView();
        }
    } catch (error) {
        console.error('Error toggling like:', error);
    }
}

// Search Function
function handleSearch(e) {
    const query = e.target.value.toLowerCase().trim();
    
    if (!query) {
        elements.searchResults.innerHTML = '<p style="color: #94a3b8;">Start typing to search...</p>';
        return;
    }
    
    const results = state.songs.filter(song => 
        song.title.toLowerCase().includes(query) ||
        song.artist.toLowerCase().includes(query) ||
        song.album.toLowerCase().includes(query)
    );
    
    renderSearchResults(results);
}

function renderSearchResults(songs) {
    elements.searchResults.innerHTML = '';
    
    if (songs.length === 0) {
        elements.searchResults.innerHTML = '<p style="color: #94a3b8;">No results found.</p>';
        return;
    }
    
    songs.forEach(song => {
        const isLiked = state.likedSongs.has(song.id);
        const songCard = document.createElement('div');
        songCard.className = 'song-card';
        songCard.innerHTML = `
            <img src="${getCoverUrl(song.cover_url)}" alt="${song.title}" class="song-cover">
            <div class="song-info">
                <div class="song-title">${song.title}</div>
                <div class="song-artist">${song.artist}</div>
            </div>
            <div class="song-actions">
                <button class="btn-play-song" data-song-id="${song.id}">
                    <i data-lucide="play" width="16" height="16"></i>
                    Play
                </button>
                <button class="btn-like ${isLiked ? 'liked' : ''}" data-song-id="${song.id}">
                    <i data-lucide="heart" width="20" height="20"></i>
                </button>
            </div>
        `;
        
        songCard.querySelector('.btn-play-song').addEventListener('click', () => playSong(song, songs));
        songCard.querySelector('.btn-like').addEventListener('click', (e) => toggleLike(song.id, e.currentTarget));
        
        elements.searchResults.appendChild(songCard);
    });
    
    if (window.lucide) {
        lucide.createIcons();
    }
}

// Playlist Management
async function handleCreatePlaylist(e) {
    e.preventDefault();
    
    if (!state.user) {
        showNotification('You must be logged in to create a playlist.', 'warning');
        return;
    }
    
    const name = document.getElementById('playlist-name').value.trim();
    const description = document.getElementById('playlist-desc').value.trim();
    const coverFile = elements.createPlaylistCoverFile.files[0];
    
    if (!name) {
        showNotification('Please enter a playlist name.', 'warning');
        return;
    }
    
    const submitBtn = elements.createPlaylistForm.querySelector('button[type="submit"]');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating...';
    
    try {
        let coverUrl = DEFAULT_COVER_URL;
        
        if (coverFile) {
            const fileName = `playlist_cover_${Date.now()}_${Math.random().toString(36).substring(7)}`;
            const { error: uploadError } = await supabase.storage
                .from('covers')
                .upload(fileName, coverFile, { upsert: false });
                
            if (uploadError) throw uploadError;
            
            const { data } = supabase.storage.from('covers').getPublicUrl(fileName);
            coverUrl = data.publicUrl;
        }
        
        const { data, error } = await supabase
            .from('playlists')
            .insert({
                user_id: state.user.id,
                name: name,
                description: description,
                cover_url: coverUrl
            })
            .select();
        
        if (error) throw error;
        
        elements.createPlaylistForm.reset();
        elements.createPlaylistCoverPreview.classList.add('hidden');
        elements.createPlaylistCoverFile.value = '';
        
        await loadPlaylists();
        switchView('library');
    } catch (error) {
        console.error('Error creating playlist:', error);
        showNotification(`Failed to create playlist: ${error.message}`, 'error', 6000);
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
    }
}

// Utility Functions
function formatTime(seconds) {
    if (!seconds || isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function formatDuration(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// Upload Functions
function setupUploadListeners() {
    // Audio file upload area
    elements.audioUploadArea.addEventListener('click', () => elements.audioFileInput.click());
    elements.audioFileInput.addEventListener('change', handleAudioFileSelect);
    
    // Folder upload
    elements.uploadFolderBtn.addEventListener('click', () => elements.folderInput.click());
    elements.folderInput.addEventListener('change', handleFolderSelect);

    // URL Import
    const importUrlBtn = document.getElementById('import-url-btn');
    const urlImportContainer = document.getElementById('url-import-container');
    const confirmImportBtn = document.getElementById('confirm-import-btn');
    const importUrlInput = document.getElementById('import-url-input');

    importUrlBtn?.addEventListener('click', () => {
        urlImportContainer.classList.toggle('hidden');
        importUrlInput.focus();
    });

    confirmImportBtn?.addEventListener('click', async () => {
        const url = importUrlInput.value.trim();
        if (!url) return;

        const originalText = confirmImportBtn.textContent;
        confirmImportBtn.disabled = true;
        confirmImportBtn.textContent = 'Downloading...';
        
        try {
            const downloadApiBaseUrl = getDownloadApiBaseUrl();
            const response = await fetch(`${downloadApiBaseUrl}/download?url=${encodeURIComponent(url)}`);
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Download failed');
            }
            
            const blob = await response.blob();
            
            // Get metadata from headers
            const title = decodeURIComponent(response.headers.get('X-Title') || '');
            const artist = decodeURIComponent(response.headers.get('X-Artist') || '');
            const album = decodeURIComponent(response.headers.get('X-Album') || '');
            const cover = decodeURIComponent(response.headers.get('X-Cover') || '');

            // Get filename from Content-Disposition header if possible, else default
            const contentDisposition = response.headers.get('Content-Disposition');
            let filename = 'imported_song.mp3';
            if (contentDisposition) {
                const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
                if (filenameMatch && filenameMatch[1]) {
                    filename = filenameMatch[1];
                }
            }

            const file = new File([blob], filename, { type: 'audio/mpeg' });
            
            // Reuse existing file selection logic
            // We need to manually set the file to the input if we want it to be submittable via the form normally,
            // but file inputs are read-only. 
            // Instead, we'll simulate the event and store the file in a way handleUploadSubmit can use,
            // OR we just update the UI and let the user fill the rest, but we need to ensure handleUploadSubmit uses THIS file.
            
            // Hack: We can't set input.files. We'll store it in a custom property on the input element
            // and modify handleUploadSubmit to check for it.
            elements.audioFileInput._customFile = file;
            elements.coverFileInput._importedCoverUrl = cover || DEFAULT_COVER_URL;
            
            // Trigger the UI update
            await handleAudioFileSelect({ target: { files: [file] } });
            
            // Populate metadata fields from server headers (overwriting filename-based guess)
            if (title) elements.songTitleInput.value = title;
            if (artist) elements.songArtistInput.value = artist;
            if (album) elements.songAlbumInput.value = album;
            
            urlImportContainer.classList.add('hidden');
            importUrlInput.value = '';
            
        } catch (error) {
            showNotification(`Import failed: ${error.message}`, 'error', 7000);
            console.error(error);
        } finally {
            confirmImportBtn.disabled = false;
            confirmImportBtn.textContent = originalText;
        }
    });

    // Cover file upload area
    elements.coverUploadArea.addEventListener('click', () => elements.coverFileInput.click());
    elements.coverFileInput.addEventListener('change', handleCoverFileSelect);
    
    // Drag and drop for audio
    elements.audioUploadArea.addEventListener('dragover', handleDragOver);
    elements.audioUploadArea.addEventListener('dragleave', handleDragLeave);
    elements.audioUploadArea.addEventListener('drop', (e) => handleDrop(e, 'audio'));
    
    // Drag and drop for cover
    elements.coverUploadArea.addEventListener('dragover', handleDragOver);
    elements.coverUploadArea.addEventListener('dragleave', handleDragLeave);
    elements.coverUploadArea.addEventListener('drop', (e) => handleDrop(e, 'cover'));
    
    // Form submission
    elements.uploadForm.addEventListener('submit', handleUploadSubmit);
    elements.cancelUploadBtn.addEventListener('click', () => {
        resetUploadForm();
        switchView('home');
    });
}

function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.classList.add('drag-over');
}

function handleDragLeave(e) {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.classList.remove('drag-over');
}

function handleDrop(e, type) {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.classList.remove('drag-over');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        if (type === 'audio') {
            elements.audioFileInput.files = files;
            handleAudioFileSelect({ target: { files } });
        } else {
            elements.coverFileInput.files = files;
            handleCoverFileSelect({ target: { files } });
        }
    }
}

async function handleAudioFileSelect(e) {
    const file = e.target.files ? e.target.files[0] : null;
    if (!file) return;
    
    // Clear custom file if a new file is selected via input
    if (e.target === elements.audioFileInput) {
        elements.audioFileInput._customFile = null;
    }
    
    // Validate file type
    const validTypes = ['audio/mpeg', 'audio/mp3', 'audio/flac', 'audio/wav', 'audio/x-wav', 'audio/mp4', 'audio/x-m4a'];
    const validExtensions = ['.mp3', '.flac', '.wav', '.m4a'];
    const hasValidType = validTypes.includes(file.type) || validExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
    
    if (!hasValidType) {
        showNotification('Please select a valid audio file (MP3, FLAC, WAV, or M4A)', 'warning');
        elements.audioFileInput.value = '';
        return;
    }
    
    // Validate file size (50MB)
    if (file.size > 50 * 1024 * 1024) {
        showNotification('Audio file is too large. Maximum size is 50MB.', 'warning');
        elements.audioFileInput.value = '';
        return;
    }
    
    // Show file info
    elements.audioFileInfo.innerHTML = `
        <i data-lucide="check-circle" width="20" height="20"></i>
        <div class="file-info-text">
            <div class="file-name">${file.name}</div>
            <div class="file-size">${formatFileSize(file.size)}</div>
        </div>
    `;
    elements.audioFileInfo.classList.remove('hidden');
    
    // Extract metadata
    await extractAudioMetadata(file);
    
    if (window.lucide) {
        lucide.createIcons();
    }
}

function handleCoverFileSelect(e) {
    const file = e.target.files[0];
    if (!file) return;

    delete elements.coverFileInput._importedCoverUrl;
    
    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
        showNotification('Please select a valid image file (JPG, PNG, or WEBP)', 'warning');
        elements.coverFileInput.value = '';
        return;
    }
    
    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
        showNotification('Cover image is too large. Maximum size is 5MB.', 'warning');
        elements.coverFileInput.value = '';
        return;
    }
    
    // Show file info
    elements.coverFileInfo.innerHTML = `
        <i data-lucide="check-circle" width="20" height="20"></i>
        <div class="file-info-text">
            <div class="file-name">${file.name}</div>
            <div class="file-size">${formatFileSize(file.size)}</div>
        </div>
    `;
    elements.coverFileInfo.classList.remove('hidden');
    
    // Show preview
    const reader = new FileReader();
    reader.onload = (e) => {
        elements.coverPreview.innerHTML = `<img src="${e.target.result}" alt="Cover preview">`;
        elements.coverPreview.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
    
    if (window.lucide) {
        lucide.createIcons();
    }
}

async function extractAudioMetadata(file) {
    try {
        // Create audio element to extract duration
        const audio = new Audio();
        const url = URL.createObjectURL(file);
        
        audio.src = url;
        
        return new Promise((resolve) => {
            audio.addEventListener('loadedmetadata', () => {
                const duration = Math.floor(audio.duration);
                elements.songDurationInput.value = duration;
                
                // Try to extract filename as title if not set
                if (!elements.songTitleInput.value) {
                    const filename = file.name.replace(/\.[^/.]+$/, ""); // Remove extension
                    elements.songTitleInput.value = filename;
                }
                
                URL.revokeObjectURL(url);
                resolve();
            });
            
            audio.addEventListener('error', () => {
                console.error('Error loading audio metadata');
                URL.revokeObjectURL(url);
                resolve();
            });
        });
    } catch (error) {
        console.error('Error extracting audio metadata:', error);
    }
}

async function handleUploadSubmit(e) {
    e.preventDefault();
    
    if (!state.user) {
        showNotification('You must be logged in to upload music.', 'warning');
        return;
    }
    
    const audioFile = elements.audioFileInput._customFile || elements.audioFileInput.files[0];
    if (!audioFile) {
        showNotification('Please select an audio file.', 'warning');
        return;
    }
    
    const title = elements.songTitleInput.value.trim();
    const artist = elements.songArtistInput.value.trim();
    const album = elements.songAlbumInput.value.trim() || 'Unknown Album';
    const duration = parseInt(elements.songDurationInput.value);
    
    if (!title || !artist) {
        showNotification('Please fill in the title and artist fields.', 'warning');
        return;
    }
    
    // Disable form
    elements.uploadSubmitBtn.disabled = true;
    elements.cancelUploadBtn.disabled = true;
    elements.uploadProgress.classList.remove('hidden');
    
    try {
        // Upload audio file
        elements.uploadStatus.textContent = 'Uploading audio file...';
        elements.progressBar.style.width = '10%';
        
        const audioFileName = `${Date.now()}_${audioFile.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
        const { data: audioData, error: audioError } = await supabase.storage
            .from('songs')
            .upload(audioFileName, audioFile, {
                cacheControl: '3600',
                upsert: false
            });
        
        if (audioError) throw audioError;
        
        elements.progressBar.style.width = '40%';
        
        // Get public URL for audio
        const { data: { publicUrl: audioUrl } } = supabase.storage
            .from('songs')
            .getPublicUrl(audioFileName);
        
        // Upload cover if provided
        let coverUrl = elements.coverFileInput._importedCoverUrl || DEFAULT_COVER_URL;
        const coverFile = elements.coverFileInput.files[0];
        
        if (coverFile) {
            elements.uploadStatus.textContent = 'Uploading cover image...';
            elements.progressBar.style.width = '60%';
            
            const coverFileName = `${Date.now()}_${coverFile.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
            const { data: coverData, error: coverError } = await supabase.storage
                .from('covers')
                .upload(coverFileName, coverFile, {
                    cacheControl: '3600',
                    upsert: false
                });
            
            if (coverError) {
                console.error('Cover upload error:', coverError);
            } else {
                const { data: { publicUrl } } = supabase.storage
                    .from('covers')
                    .getPublicUrl(coverFileName);
                coverUrl = publicUrl;
            }
        }
        
        elements.progressBar.style.width = '80%';
        
        // Insert song into database
        elements.uploadStatus.textContent = 'Saving song information...';
        
        const { data: songData, error: songError } = await supabase
            .from('songs')
            .insert({
                title,
                artist,
                album,
                duration,
                audio_url: audioUrl,
                cover_url: coverUrl,
                uploaded_by: state.user.id
            })
            .select();
        
        if (songError) throw songError;
        
        elements.progressBar.style.width = '100%';
        elements.uploadStatus.textContent = 'Upload complete!';
        
        // Success
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        showNotification(`"${title}" uploaded successfully!`, 'success');
        
        // Reset form and reload songs
        resetUploadForm();
        await loadSongs();
        switchView('home');
        
    } catch (error) {
        console.error('Upload error:', error);
        elements.uploadStatus.textContent = 'Upload failed';
        showNotification(`Failed to upload song: ${error.message}`, 'error', 7000);
    } finally {
        elements.uploadSubmitBtn.disabled = false;
        elements.cancelUploadBtn.disabled = false;
    }
}

function resetUploadForm() {
    elements.uploadForm.reset();
    elements.audioFileInfo.classList.add('hidden');
    elements.coverFileInfo.classList.add('hidden');
    elements.coverPreview.classList.add('hidden');
    elements.uploadProgress.classList.add('hidden');
    elements.progressBar.style.width = '0%';
    elements.audioFileInput.value = '';
    elements.coverFileInput.value = '';
    delete elements.coverFileInput._importedCoverUrl;
    // Clear custom file from import
    if (elements.audioFileInput._customFile) {
        elements.audioFileInput._customFile = null;
    }
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}


// Folder Upload Logic
async function handleFolderSelect(e) {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    const audioFiles = files.filter(file => {
        const validTypes = ['audio/mpeg', 'audio/mp3', 'audio/flac', 'audio/wav', 'audio/x-wav', 'audio/mp4', 'audio/x-m4a'];
        const validExtensions = ['.mp3', '.flac', '.wav', '.m4a'];
        return validTypes.includes(file.type) || validExtensions.some(ext => file.name.toLowerCase().endsWith(ext));
    });

    if (audioFiles.length === 0) {
        showNotification('No valid audio files found in the selected folder.', 'warning');
        return;
    }

    if (!confirm(`Found ${audioFiles.length} audio files. Do you want to upload them all?`)) {
        elements.folderInput.value = '';
        return;
    }

    elements.uploadProgress.classList.remove('hidden');
    elements.uploadSubmitBtn.disabled = true;
    elements.cancelUploadBtn.disabled = true;
    elements.uploadFolderBtn.disabled = true;

    let uploadedCount = 0;
    let failedCount = 0;

    for (let i = 0; i < audioFiles.length; i++) {
        const file = audioFiles[i];
        const progress = Math.round(((i) / audioFiles.length) * 100);
        elements.progressBar.style.width = `${progress}%`;
        elements.uploadStatus.textContent = `Uploading ${i + 1}/${audioFiles.length}: ${file.name}`;

        try {
            await uploadSingleFile(file);
            uploadedCount++;
        } catch (error) {
            console.error(`Failed to upload ${file.name}:`, error);
            failedCount++;
        }
    }

    elements.progressBar.style.width = '100%';
    elements.uploadStatus.textContent = `Upload complete! Success: ${uploadedCount}, Failed: ${failedCount}`;
    
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    showNotification(`Folder upload complete. Successfully uploaded: ${uploadedCount}, failed: ${failedCount}.`, failedCount > 0 ? 'warning' : 'success', 6500);
    
    resetUploadForm();
    await loadSongs();
    switchView('home');
    
    elements.uploadSubmitBtn.disabled = false;
    elements.cancelUploadBtn.disabled = false;
    elements.uploadFolderBtn.disabled = false;
}

async function uploadSingleFile(file) {
    // Extract metadata (basic)
    const title = file.name.replace(/\.[^/.]+$/, "");
    const artist = 'Unknown Artist'; // Default since we can't easily parse ID3 in browser without library
    const album = 'Unknown Album';
    
    // Get duration
    const duration = await new Promise((resolve) => {
        const audio = new Audio();
        const url = URL.createObjectURL(file);
        audio.src = url;
        audio.addEventListener('loadedmetadata', () => {
            resolve(Math.floor(audio.duration));
            URL.revokeObjectURL(url);
        });
        audio.addEventListener('error', () => {
            resolve(0);
            URL.revokeObjectURL(url);
        });
    });

    // Upload file
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const { error: uploadError } = await supabase.storage
        .from('songs')
        .upload(fileName, file, {
            cacheControl: '3600',
            upsert: false
        });

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
        .from('songs')
        .getPublicUrl(fileName);

    // Insert DB record
    const { error: dbError } = await supabase
        .from('songs')
        .insert({
            title,
            artist,
            album,
            duration,
            audio_url: publicUrl,
            cover_url: DEFAULT_COVER_URL,
            uploaded_by: state.user.id
        });

    if (dbError) throw dbError;
}

// Playlist Editing Logic
let editingPlaylistId = null;

async function openEditPlaylistModal() {
    if (!state.selectedPlaylistId) return;
    editingPlaylistId = state.selectedPlaylistId;
    
    try {
        const { data: playlist, error } = await supabase
            .from('playlists')
            .select('*')
            .eq('id', editingPlaylistId)
            .single();
            
        if (error) throw error;
        
        elements.editPlaylistName.value = playlist.name;
        elements.editPlaylistDesc.value = playlist.description || '';
        elements.editPlaylistCoverPreview.innerHTML = `<img src="${getCoverUrl(playlist.cover_url)}" alt="Cover">`;
        elements.editPlaylistCoverPreview.classList.remove('hidden');
        
        elements.editPlaylistModal.classList.remove('hidden');
    } catch (error) {
        console.error('Error fetching playlist details:', error);
        showNotification('Failed to load playlist details.', 'error');
    }
}

function handleEditPlaylistCoverSelect(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
        elements.editPlaylistCoverPreview.innerHTML = `<img src="${e.target.result}" alt="Cover preview">`;
        elements.editPlaylistCoverPreview.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
}

function handleEditSongCoverSelect(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
        elements.editSongCoverPreview.innerHTML = `<img src="${e.target.result}" alt="Cover preview">`;
        elements.editSongCoverPreview.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
}

async function savePlaylistEdit(e) {
    e.preventDefault();
    if (!editingPlaylistId) return;
    
    const name = elements.editPlaylistName.value.trim();
    const description = elements.editPlaylistDesc.value.trim();
    const coverFile = elements.editPlaylistCoverFile.files[0];
    const coverUrlInput = elements.editPlaylistCoverUrl.value.trim();
    
    if (!name) {
        showNotification('Playlist name is required.', 'warning');
        return;
    }
    
    elements.savePlaylistEditBtn.disabled = true;
    elements.savePlaylistEditBtn.textContent = 'Saving...';
    
    try {
        let coverUrl = null;
        
        if (coverFile) {
            const fileName = `playlist_${editingPlaylistId}_${Date.now()}`;
            const { error: uploadError } = await supabase.storage
                .from('covers')
                .upload(fileName, coverFile, { upsert: true });
                
            if (uploadError) throw uploadError;
            
            const { data } = supabase.storage.from('covers').getPublicUrl(fileName);
            coverUrl = data.publicUrl;
        } else if (coverUrlInput) {
            coverUrl = coverUrlInput;
        }
        
        const updates = {
            name,
            description,
            updated_at: new Date().toISOString()
        };
        
        if (coverUrl) {
            updates.cover_url = coverUrl;
        }
        
        const { error } = await supabase
            .from('playlists')
            .update(updates)
            .eq('id', editingPlaylistId);
            
        if (error) throw error;
        
        elements.editPlaylistModal.classList.add('hidden');
        await loadPlaylist(editingPlaylistId);
        await loadPlaylists(); // Refresh sidebar
        
    } catch (error) {
        console.error('Error updating playlist:', error);
        showNotification('Failed to update playlist.', 'error');
    } finally {
        elements.savePlaylistEditBtn.disabled = false;
        elements.savePlaylistEditBtn.textContent = 'Save Changes';
    }
}

// Song Editing Logic
let editingSongId = null;

function openEditSongModal(song) {
    editingSongId = song.id;
    elements.editSongTitle.value = song.title;
    elements.editSongArtist.value = song.artist;
    elements.editSongAlbum.value = song.album || '';
    
    // Reset cover inputs
    elements.editSongCoverFile.value = '';
    elements.editSongCoverUrl.value = '';
    elements.editSongCoverPreview.classList.add('hidden');
    elements.editSongCoverPreview.innerHTML = '';
    
    elements.editSongModal.classList.remove('hidden');
}

async function saveSongEdit(e) {
    e.preventDefault();
    if (!editingSongId) return;
    
    const title = elements.editSongTitle.value.trim();
    const artist = elements.editSongArtist.value.trim();
    const album = elements.editSongAlbum.value.trim();
    const coverFile = elements.editSongCoverFile.files[0];
    const coverUrlInput = elements.editSongCoverUrl.value.trim();
    
    if (!title || !artist) {
        showNotification('Title and Artist are required.', 'warning');
        return;
    }
    
    elements.saveSongEditBtn.disabled = true;
    elements.saveSongEditBtn.textContent = 'Saving...';
    
    try {
        let coverUrl = null;
        
        if (coverFile) {
            const fileName = `song_${editingSongId}_${Date.now()}`;
            const { error: uploadError } = await supabase.storage
                .from('covers')
                .upload(fileName, coverFile, { upsert: true });
                
            if (uploadError) throw uploadError;
            
            const { data } = supabase.storage.from('covers').getPublicUrl(fileName);
            coverUrl = data.publicUrl;
        } else if (coverUrlInput) {
            coverUrl = coverUrlInput;
        }

        const updates = { title, artist, album };
        if (coverUrl) {
            updates.cover_url = coverUrl;
        }

        const { error } = await supabase
            .from('songs')
            .update(updates)
            .eq('id', editingSongId);
            
        if (error) throw error;
        
        elements.editSongModal.classList.add('hidden');
        
        // Refresh current view
        if (state.activeView === 'home' || state.activeView === 'search') {
            await loadSongs();
        } else if (state.activeView === 'playlist-view') {
            await loadPlaylist(state.selectedPlaylistId);
        } else if (state.activeView === 'liked') {
            await loadLikedSongsView();
        }
        
        // Update player if current song was edited
        if (state.currentSong && state.currentSong.id === editingSongId) {
            state.currentSong.title = title;
            state.currentSong.artist = artist;
            if (coverUrl) {
                state.currentSong.cover_url = coverUrl;
                elements.playerCover.src = coverUrl;
            }
            updatePlayerUI();
        }
        
    } catch (error) {
        console.error('Error updating song:', error);
        showNotification('Failed to update song.', 'error');
    } finally {
        elements.saveSongEditBtn.disabled = false;
        elements.saveSongEditBtn.textContent = 'Save Changes';
    }
}

async function deleteSong(song) {
    if (!confirm(`Are you sure you want to delete "${song.title}"? This action cannot be undone.`)) {
        return;
    }

    try {
        // 1. Delete from Storage (Audio)
        if (song.audio_url) {
            try {
                const urlObj = new URL(song.audio_url);
                const pathParts = urlObj.pathname.split('/');
                // Assuming URL structure: .../songs/filename
                // or .../songs/folder/filename
                // The bucket name is 'songs'.
                
                // Find 'songs' in path and get everything after it
                const songsIndex = pathParts.indexOf('songs');
                if (songsIndex !== -1 && songsIndex < pathParts.length - 1) {
                    const filePath = pathParts.slice(songsIndex + 1).join('/');
                    // Decode URI component in case of spaces/special chars
                    const decodedPath = decodeURIComponent(filePath);
                    
                    const { error: storageError } = await supabase.storage
                        .from('songs')
                        .remove([decodedPath]);
                        
                    if (storageError) console.warn('Failed to delete audio file from storage:', storageError);
                }
            } catch (e) {
                console.warn('Error parsing audio URL for deletion:', e);
            }
        }

        // 2. Delete from Database
        const { error: dbError } = await supabase
            .from('songs')
            .delete()
            .eq('id', song.id);

        if (dbError) throw dbError;

        // 3. Update UI
        // Remove from local state
        state.songs = state.songs.filter(s => s.id !== song.id);
        state.selectedSongs.delete(song.id);
        updateSelectionUI();
        
        // Stop playback if deleted song is playing
        if (state.currentSong && state.currentSong.id === song.id) {
            elements.audioPlayer.pause();
            elements.audioPlayer.src = '';
            state.currentSong = null;
            state.isPlaying = false;
            updatePlayerUI();
        }
        
        // Refresh view
        if (state.activeView === 'home' || state.activeView === 'search') {
            renderSongs(state.songs);
        } else if (state.activeView === 'playlist-view') {
            await loadPlaylist(state.selectedPlaylistId);
        } else if (state.activeView === 'liked') {
            await loadLikedSongsView();
        }
        
        showNotification('Song deleted successfully.', 'success');

    } catch (error) {
        console.error('Error deleting song:', error);
        showNotification('Failed to delete song.', 'error');
    }
}

// Create Playlist Cover Logic
function handleCreatePlaylistCoverSelect(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
        elements.createPlaylistCoverPreview.innerHTML = `<img src="${e.target.result}" alt="Cover preview">`;
        elements.createPlaylistCoverPreview.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
}

// Start the app
init();

// Sidebar Toggle Logic
function toggleSidebar() {
    elements.sidebar.classList.toggle('collapsed');
    elements.mainLayout.classList.toggle('collapsed-sidebar');
    
    // Update icon
    const img = elements.sidebarToggle.querySelector('img');
    if (elements.sidebar.classList.contains('collapsed')) {
        img.src = 'assets/sidebar-uncollapse.png';
    } else {
        img.src = 'assets/sidebar-collapse.png';
    }
}

// Selection Logic
function toggleSongSelection(songId, isSelected) {
    if (isSelected) {
        state.selectedSongs.add(songId);
    } else {
        state.selectedSongs.delete(songId);
    }
    updateSelectionUI();
}

function toggleSelectAll(isChecked, songs) {
    if (isChecked) {
        songs.forEach(song => state.selectedSongs.add(song.id));
    } else {
        state.selectedSongs.clear();
    }
    
    // Update all checkboxes in the current view
    const checkboxes = document.querySelectorAll('.select-song');
    checkboxes.forEach(cb => cb.checked = isChecked);
    
    updateSelectionUI();
}

function updateSelectionUI() {
    const count = state.selectedSongs.size;
    if (count > 0) {
        elements.selectionBar.classList.remove('hidden');
        elements.selectionCount.textContent = `${count} selected`;
        elements.deleteSelectedBtn.innerHTML = `
            <i data-lucide="trash-2" width="16" height="16"></i>
            Delete Selected
        `;
    } else {
        elements.selectionBar.classList.add('hidden');
    }
    
    if (window.lucide) {
        lucide.createIcons();
    }
}

async function deleteSelectedSongs() {
    const count = state.selectedSongs.size;
    if (count === 0) return;
    
    if (!confirm(`Are you sure you want to delete ${count} selected songs? This action cannot be undone.`)) {
        return;
    }
    
    elements.deleteSelectedBtn.disabled = true;
    elements.deleteSelectedBtn.textContent = 'Deleting...';
    
    try {
        const songIds = Array.from(state.selectedSongs);
        
        // 1. Get songs to delete audio files
        const { data: songsToDelete, error: fetchError } = await supabase
            .from('songs')
            .select('audio_url')
            .in('id', songIds);
            
        if (fetchError) throw fetchError;
        
        // 2. Delete audio files from storage
        const pathsToDelete = [];
        songsToDelete.forEach(song => {
            if (song.audio_url) {
                try {
                    const urlObj = new URL(song.audio_url);
                    const pathParts = urlObj.pathname.split('/');
                    const songsIndex = pathParts.indexOf('songs');
                    if (songsIndex !== -1 && songsIndex < pathParts.length - 1) {
                        const filePath = pathParts.slice(songsIndex + 1).join('/');
                        pathsToDelete.push(decodeURIComponent(filePath));
                    }
                } catch (e) {
                    console.warn('Error parsing URL:', e);
                }
            }
        });
        
        if (pathsToDelete.length > 0) {
            await supabase.storage
                .from('songs')
                .remove(pathsToDelete);
        }
        
        // 3. Delete from Database
        const { error: dbError } = await supabase
            .from('songs')
            .delete()
            .in('id', songIds);
            
        if (dbError) throw dbError;
        
        // 4. Update UI
        state.selectedSongs.clear();
        state.songs = state.songs.filter(s => !songIds.includes(s.id));
        
        // Stop playback if current song is deleted
        if (state.currentSong && songIds.includes(state.currentSong.id)) {
            elements.audioPlayer.pause();
            elements.audioPlayer.src = '';
            state.currentSong = null;
            state.isPlaying = false;
            updatePlayerUI();
        }
        
        updateSelectionUI();
        
        // Refresh view
        if (state.activeView === 'home' || state.activeView === 'search') {
            renderSongs(state.songs);
        } else if (state.activeView === 'playlist-view') {
            await loadPlaylist(state.selectedPlaylistId);
        } else if (state.activeView === 'liked') {
            await loadLikedSongsView();
        }
        
        showNotification(`Successfully deleted ${count} songs.`, 'success');
        
    } catch (error) {
        console.error('Error deleting songs:', error);
        showNotification('Failed to delete selected songs.', 'error');
    } finally {
        elements.deleteSelectedBtn.disabled = false;
    }
}

// Playlist Deletion
async function deletePlaylist() {
    if (!state.selectedPlaylistId) return;
    
    if (!confirm('Are you sure you want to delete this playlist? This action cannot be undone.')) {
        return;
    }
    
    elements.playlistDeleteBtn.disabled = true;
    elements.playlistDeleteBtn.textContent = 'Deleting...';
    
    try {
        // 1. Get playlist details to check for cover image
        const { data: playlist, error: fetchError } = await supabase
            .from('playlists')
            .select('cover_url')
            .eq('id', state.selectedPlaylistId)
            .single();
            
        if (fetchError) throw fetchError;
        
        // 2. Delete cover image if it's a custom upload (contains 'covers' bucket path)
        if (playlist.cover_url && playlist.cover_url.includes('/covers/')) {
            try {
                const urlObj = new URL(playlist.cover_url);
                const pathParts = urlObj.pathname.split('/');
                const coversIndex = pathParts.indexOf('covers');
                if (coversIndex !== -1 && coversIndex < pathParts.length - 1) {
                    const filePath = pathParts.slice(coversIndex + 1).join('/');
                    await supabase.storage.from('covers').remove([decodeURIComponent(filePath)]);
                }
            } catch (e) {
                console.warn('Error deleting playlist cover:', e);
            }
        }
        
        // 3. Delete playlist (cascade should handle playlist_songs)
        const { error: deleteError } = await supabase
            .from('playlists')
            .delete()
            .eq('id', state.selectedPlaylistId);
            
        if (deleteError) throw deleteError;
        
        showNotification('Playlist deleted successfully.', 'success');
        await loadPlaylists();
        switchView('library');
        
    } catch (error) {
        console.error('Error deleting playlist:', error);
        showNotification('Failed to delete playlist.', 'error');
    } finally {
        elements.playlistDeleteBtn.disabled = false;
        elements.playlistDeleteBtn.textContent = 'Delete';
    }
}

// Add to Playlist Logic
let songsToAdd = []; // Array of song IDs

function openSelectPlaylistModal(songIds) {
    songsToAdd = Array.isArray(songIds) ? songIds : [songIds];
    
    // Render playlists
    elements.selectPlaylistList.innerHTML = '';
    
    if (state.playlists.length === 0) {
        elements.selectPlaylistList.innerHTML = '<p style="color: #94a3b8; padding: 1rem;">No playlists found. Create one first!</p>';
    } else {
        state.playlists.forEach(playlist => {
            const item = document.createElement('div');
            item.className = 'modal-list-item';
            item.innerHTML = `
                <img src="${getCoverUrl(playlist.cover_url)}" alt="${playlist.name}" class="modal-playlist-cover">
                <div class="modal-playlist-info">
                    <div class="modal-playlist-name">${playlist.name}</div>
                    <div class="modal-playlist-count">${playlist.song_count || 0} songs</div>
                </div>
                <i data-lucide="plus" width="20" height="20" style="color: #94a3b8;"></i>
            `;
            
            item.addEventListener('click', () => addSongsToPlaylist(playlist.id));
            elements.selectPlaylistList.appendChild(item);
        });
    }
    
    if (window.lucide) lucide.createIcons();
    elements.selectPlaylistModal.classList.remove('hidden');
}

async function addSongsToPlaylist(playlistId) {
    if (songsToAdd.length === 0) return;
    
    try {
        // Get current max position
        const { data: existing, error: existingErr } = await supabase
            .from('playlist_songs')
            .select('position')
            .eq('playlist_id', playlistId)
            .order('position', { ascending: false })
            .limit(1);
            
        let startPos = 0;
        if (!existingErr && existing && existing.length > 0) {
            startPos = (existing[0].position ?? -1) + 1;
        }
        
        const rows = songsToAdd.map((songId, idx) => ({
            playlist_id: playlistId,
            song_id: songId,
            position: startPos + idx
        }));
        
        const { error } = await supabase
            .from('playlist_songs')
            .insert(rows);
            
        if (error) throw error;
        
        elements.selectPlaylistModal.classList.add('hidden');
        
        // Clear selection if bulk add
        if (state.selectedSongs.size > 0) {
            state.selectedSongs.clear();
            updateSelectionUI();
            // Uncheck boxes
            document.querySelectorAll('.select-song').forEach(cb => cb.checked = false);
            document.getElementById('select-all-songs').checked = false;
        }
        
        showNotification(`Added ${songsToAdd.length} song(s) to playlist.`, 'success');
        
        // Refresh if viewing that playlist
        if (state.activeView === 'playlist-view' && state.selectedPlaylistId === playlistId) {
            await loadPlaylist(playlistId);
        }
        
    } catch (error) {
        console.error('Error adding songs to playlist:', error);
        showNotification('Failed to add songs to playlist.', 'error');
    }
}
