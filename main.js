window.addEventListener('DOMContentLoaded', () => {
    const loaderContainer = document.getElementById('loader-container');
    const enterOverlay = document.getElementById('enter-overlay');
    const content = document.getElementById('content');
    const audio = document.getElementById('bg-music');
    const bgVideo = document.querySelector('.video-bg video');

    const playBtn = document.getElementById('play-btn');
    const playIcon = playBtn ? playBtn.querySelector('i') : null;
    const albumArt = document.getElementById('album-art');
    const albumArtWrapper = document.getElementById('album-art-wrapper');
    const trackTitle = document.getElementById('track-title');
    const trackCounter = document.getElementById('track-counter');
    const timerProgress = document.getElementById('timer-progress');
    const timerBar = document.getElementById('timer-bar');
    const currentTimeDisplay = document.getElementById('current-time');
    const totalDurationDisplay = document.getElementById('total-duration');
    const playlistBtns = document.querySelectorAll('.playlist-btn');

    const tracks = [
        {
            src: 'audio/og%20pila%20-%20bluetooth.mp3',
            art: 'images/monkey.jpg',
            title: 'op pila - bluetooth'
        },
        {
            src: 'audio/Internetowe%20Wybryki.mp3',
            art: 'images/Int_Wyb.png',
            title: 'Internetowe Wybryki'
        }
    ];
    let currentTrack = 0;

    // ===== LANYARD DISCORD PROFILE =====
    const DISCORD_USER_ID = '1521486240204062770';

    function formatMs(ms) {
        if (!ms || isNaN(ms)) return '0:00';
        const secs = Math.floor(ms / 1000) % 60;
        const mins = Math.floor(ms / 60000);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    function updateDiscordProfile(data) {
        const avatar = document.getElementById('discord-avatar');
        const username = document.getElementById('discord-username');
        const statusPill = document.getElementById('discord-status-pill');
        const statusDot = document.getElementById('status-dot');
        const activityDiv = document.getElementById('discord-activity');

        if (!data) return;

        // Avatar & Username
        if (data.discord_user) {
            const user = data.discord_user;
            const avatarHash = user.avatar;
            if (avatarHash && avatar) {
                avatar.src = `https://cdn.discordapp.com/avatars/${user.id}/${avatarHash}.${avatarHash.startsWith('a_') ? 'gif' : 'png'}?size=128`;
            }
            if (username) {
                username.textContent = user.global_name || user.display_name || user.username || 'nesza';
            }
        }

        // Status
        const status = data.discord_status || 'offline';
        if (statusDot) {
            statusDot.className = 'status-dot ' + status;
        }
        if (statusPill) {
            const statusNames = {
                online: 'Online',
                idle: 'Idle',
                dnd: 'Do Not Disturb',
                offline: 'Offline'
            };
            statusPill.className = 'status-pill ' + status;
            statusPill.textContent = statusNames[status] || 'Offline';
        }

        // Activity
        if (!activityDiv) return;
        activityDiv.innerHTML = '';

        // Listening to Spotify
        if (data.listening_to_spotify && data.spotify) {
            const sp = data.spotify;
            const elapsed = Date.now() - sp.timestamps.start;
            const total = sp.timestamps.end - sp.timestamps.start;
            const progress = Math.min(Math.max((elapsed / total) * 100, 0), 100);

            activityDiv.innerHTML = `
                <div class="activity-spotify">
                    <div class="spotify-header">
                        <img src="images/spotify.svg" class="spotify-icon-img" alt="Spotify">
                        <span class="activity-label">Listening to Spotify</span>
                        <div class="eq-bars">
                            <span class="bar"></span>
                            <span class="bar"></span>
                            <span class="bar"></span>
                        </div>
                    </div>
                    <div class="activity-main">
                        <img class="activity-img" src="${sp.album_art_url}" alt="Album Art">
                        <div class="activity-details">
                            <div class="activity-name">${sp.song}</div>
                            <div class="activity-state">by ${sp.artist}</div>
                        </div>
                    </div>
                    <div class="spotify-progress">
                        <div class="spotify-bar-bg">
                            <div class="spotify-bar-fill" style="width: ${progress}%"></div>
                        </div>
                        <div class="spotify-times">
                            <span>${formatMs(elapsed)}</span>
                            <span>${formatMs(total)}</span>
                        </div>
                    </div>
                </div>
            `;
            return;
        }

        // Game or other activities
        if (data.activities && data.activities.length > 0) {
            const activity = data.activities.find(a => a.type !== 4);
            if (activity) {
                let imgSrc = 'images/discord.svg';
                if (activity.assets && activity.assets.large_image) {
                    const rawImg = activity.assets.large_image;
                    if (rawImg.startsWith('mp:external/')) {
                        imgSrc = `https://media.discordapp.net/external/${rawImg.slice(12)}`;
                    } else if (!rawImg.startsWith('http')) {
                        imgSrc = `https://cdn.discordapp.com/app-assets/${activity.application_id}/${rawImg}.png`;
                    } else {
                        imgSrc = rawImg;
                    }
                }

                const typeLabels = ['Playing', 'Streaming', 'Listening to', 'Watching', '', 'Competing in'];
                const label = typeLabels[activity.type] || 'Playing';

                activityDiv.innerHTML = `
                    <div class="activity-game">
                        <img class="activity-img" src="${imgSrc}" alt="Activity" onerror="this.src='images/discord.svg'">
                        <div class="activity-details">
                            <div class="activity-label">${label}</div>
                            <div class="activity-name">${activity.name}</div>
                            ${activity.details ? `<div class="activity-state">${activity.details}</div>` : ''}
                            ${activity.state ? `<div class="activity-state">${activity.state}</div>` : ''}
                        </div>
                    </div>
                `;
                return;
            }
        }

        // Custom status or fallback
        const customStatus = data.activities ? data.activities.find(a => a.type === 4) : null;
        if (customStatus && customStatus.state) {
            const emojiStr = customStatus.emoji ? customStatus.emoji.name + ' ' : '';
            activityDiv.innerHTML = `<div class="custom-status"><span class="status-emoji">${emojiStr}</span><span class="status-text">${customStatus.state}</span></div>`;
        } else {
            activityDiv.innerHTML = '<div class="no-activity"><i class="fa fa-moon-o"></i> No current activity</div>';
        }
    }

    function fetchLanyard() {
        fetch(`https://api.lanyard.rest/v1/users/${DISCORD_USER_ID}`)
            .then(res => res.json())
            .then(json => {
                if (json.success) {
                    updateDiscordProfile(json.data);
                }
            })
            .catch(err => console.log('Lanyard fetch error:', err));
    }

    function connectLanyardWS() {
        try {
            const ws = new WebSocket('wss://api.lanyard.rest/socket');

            ws.onopen = () => {
                ws.send(JSON.stringify({
                    op: 2,
                    d: { subscribe_to_id: DISCORD_USER_ID }
                }));
            };

            ws.onmessage = (event) => {
                const msg = JSON.parse(event.data);
                if (msg.op === 1) {
                    setInterval(() => {
                        if (ws.readyState === WebSocket.OPEN) {
                            ws.send(JSON.stringify({ op: 3 }));
                        }
                    }, msg.d.heartbeat_interval);
                }
                if (msg.op === 0 && (msg.t === 'INIT_STATE' || msg.t === 'PRESENCE_UPDATE')) {
                    updateDiscordProfile(msg.d);
                }
            };

            ws.onclose = () => {
                setTimeout(connectLanyardWS, 5000);
            };

            ws.onerror = () => {
                ws.close();
            };
        } catch (e) {
            console.log('WS Connection error:', e);
        }
    }

    fetchLanyard();
    connectLanyardWS();

    setInterval(() => {
        const fill = document.querySelector('.spotify-bar-fill');
        if (fill) {
            fetchLanyard();
        }
    }, 10000);


    // ===== MUSIC PLAYER =====

    const formatTime = (seconds) => {
        if (!seconds || isNaN(seconds)) return '00:00';
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const updatePlayStateStatus = (isPlaying) => {
        if (isPlaying) {
            if (playIcon) {
                playIcon.className = 'fa fa-pause';
            }
            if (albumArtWrapper) {
                albumArtWrapper.classList.add('playing');
            }
        } else {
            if (playIcon) {
                playIcon.className = 'fa fa-play';
            }
            if (albumArtWrapper) {
                albumArtWrapper.classList.remove('playing');
            }
        }
    };

    const loadTrack = (index, autoplay = false) => {
        currentTrack = index;
        const track = tracks[index];
        const wasPlaying = !audio.paused;

        audio.src = track.src;
        if (albumArt) albumArt.src = track.art;
        if (trackTitle) trackTitle.textContent = track.title;
        if (trackCounter) trackCounter.textContent = `${index + 1} / ${tracks.length}`;
        if (timerProgress) timerProgress.style.width = '0%';
        if (currentTimeDisplay) currentTimeDisplay.textContent = '00:00';

        playlistBtns.forEach((btn, idx) => {
            btn.classList.toggle('active', idx === index);
        });

        if (autoplay || wasPlaying) {
            audio.play().then(() => {
                updatePlayStateStatus(true);
            }).catch(err => console.log('Play failed:', err));
        } else {
            updatePlayStateStatus(false);
        }
    };

    audio.addEventListener('loadedmetadata', () => {
        if (totalDurationDisplay && audio.duration) {
            totalDurationDisplay.textContent = formatTime(audio.duration);
        }
    });

    audio.addEventListener('timeupdate', () => {
        if (audio.duration) {
            const progress = (audio.currentTime / audio.duration) * 100;
            if (timerProgress) timerProgress.style.width = `${progress}%`;
            if (currentTimeDisplay) currentTimeDisplay.textContent = formatTime(audio.currentTime);
            if (totalDurationDisplay) totalDurationDisplay.textContent = formatTime(audio.duration);
        }
    });

    audio.addEventListener('ended', () => {
        const next = (currentTrack + 1) % tracks.length;
        loadTrack(next, true);
    });

    if (timerBar) {
        timerBar.addEventListener('click', (e) => {
            const rect = timerBar.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const percentage = x / rect.width;
            if (audio.duration) {
                audio.currentTime = percentage * audio.duration;
            }
        });
    }

    if (playBtn) {
        playBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (audio.paused) {
                audio.play().then(() => updatePlayStateStatus(true)).catch(err => console.log("Play failed:", err));
            } else {
                audio.pause();
                updatePlayStateStatus(false);
            }
        });
    }

    const rewindBtn = document.getElementById('rewind-btn');
    if (rewindBtn) {
        rewindBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            audio.currentTime = Math.max(0, audio.currentTime - 10);
        });
    }

    const forwardBtn = document.getElementById('forward-btn');
    if (forwardBtn) {
        forwardBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            audio.currentTime = Math.min(audio.duration || 0, audio.currentTime + 10);
        });
    }

    const nextTrackBtn = document.getElementById('next-track-btn');
    if (nextTrackBtn) {
        nextTrackBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const next = (currentTrack + 1) % tracks.length;
            loadTrack(next, true);
        });
    }

    const restartBtn = document.getElementById('restart-btn');
    if (restartBtn) {
        restartBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            audio.currentTime = 0;
        });
    }

    playlistBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const index = parseInt(btn.dataset.index, 10);
            if (!isNaN(index) && index !== currentTrack) {
                loadTrack(index, true);
            }
        });
    });


    // ===== 3D CARD TILT EFFECT =====
    const cards = document.querySelectorAll('.glass-card');
    cards.forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            const rotateX = (y - centerY) / 20;
            const rotateY = (centerX - x) / 20;

            card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-6px)`;
        });

        card.addEventListener('mouseleave', () => {
            card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) translateY(0px)';
        });
    });


    // ===== POLISH TIME WIDGET =====
    function updatePolishTime() {
        const timeEl = document.getElementById('polish-time');
        if (!timeEl) return;
        try {
            const now = new Date();
            const options = {
                timeZone: 'Europe/Warsaw',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: false
            };
            timeEl.textContent = new Intl.DateTimeFormat('pl-PL', options).format(now);
        } catch (e) {
            const now = new Date();
            timeEl.textContent = now.toTimeString().split(' ')[0];
        }
    }
    updatePolishTime();
    setInterval(updatePolishTime, 1000);


    // ===== SITE ENTRY =====
    const enterSite = () => {
        bgVideo?.play().catch(() => {});
        audio.play().then(() => updatePlayStateStatus(true)).catch(err => console.log("Audio play failed:", err));
        enterOverlay.classList.add('hidden');
        content.classList.remove('blurry');
        enterOverlay.removeEventListener('click', enterSite);
        enterOverlay.removeEventListener('touchend', enterSite);
    };

    setTimeout(() => {
        loaderContainer.classList.add('hidden');
        setTimeout(() => {
            content.classList.remove('hidden');
            content.classList.add('visible');
            enterOverlay.classList.remove('hidden');
            enterOverlay.addEventListener('click', enterSite);
            enterOverlay.addEventListener('touchend', (e) => {
                e.preventDefault();
                enterSite();
            });
        }, 600);
    }, 1800);
});
