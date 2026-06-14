const activeUser = localStorage.getItem('social_username');
const feedMount = document.getElementById('feed-mount');
const GATEWAY_URL = 'http://127.0.0.1:8000';

if(activeUser) {
    document.getElementById('composer-module').style.display = 'block';
    document.getElementById('nav-login-btn').style.display = 'none';
    document.getElementById('nav-logout-btn').style.display = 'flex';
    document.getElementById('user-name-badge').innerText = activeUser;
    document.getElementById('user-avatar-badge').innerText = activeUser[0].toUpperCase();
    document.getElementById('composer-avatar-placeholder').innerText = activeUser[0].toUpperCase();
    fetchProfileMetadata(activeUser);
}

async function fetchProfileMetadata(user) {
    try {
        const response = await fetch(`${GATEWAY_URL}/api/user/${user}`);
        const metadata = await response.json();
        document.getElementById('followers-count-badge').innerText = metadata.followersCount;
        if(user === activeUser) {
            document.getElementById('user-bio-badge').innerText = metadata.bio;
        }
    } catch(err) { console.log(err); }
}

// Render dynamic feed cards array
function renderPostsHTML(postsArray) {
    return postsArray.map(post => {
        const isLikedByMe = post.likes ? post.likes.includes(activeUser) : false;
        const commentsHTML = post.comments ? post.comments.map(c => `
            <div class="comment-node"><strong>${c.username}</strong> ${c.text}</div>
        `).join('') : '';

        const imageTemplate = post.image ? `<div class="post-display-frame"><img src="${post.image}"></div>` : '';

        return `
            <div class="post-premium-card">
                <div class="post-header">
                    <div class="user-meta">
                        <div class="avatar-sm">${post.username ? post.username[0].toUpperCase() : '?'}</div>
                        <div>
                            <div style="font-size:14px; font-weight:700;">${post.username}</div>
                            <div style="font-size:11px; color:var(--text-muted);">Creator Network Member</div>
                        </div>
                    </div>
                    ${activeUser && post.username !== activeUser ? 
                        `<button class="btn-follow-pill" onclick="engageFollow('${post.username}', this)"><i class="fa-solid fa-user-plus"></i> Follow</button>` : ''
                    }
                </div>
                <div class="post-desc">${post.content}</div>
                ${imageTemplate}
                <div class="action-toolbar">
                    <button class="action-item ${isLikedByMe ? 'liked' : ''}" onclick="engageLike('${post._id}')">
                        <i class="${isLikedByMe ? 'fa-solid' : 'fa-regular'} fa-heart"></i> Like (${post.likes ? post.likes.length : 0})
                    </button>
                </div>
                <div class="comments-shelf">
                    <div id="dock-${post._id}">${commentsHTML}</div>
                    ${activeUser ? `
                        <div class="comment-box-row">
                            <input type="text" id="field-${post._id}" placeholder="Write an inspiring feedback comment...">
                            <button class="btn-premium" style="padding:8px 16px; font-size:12px; border-radius:10px;" onclick="engageComment('${post._id}')">Send</button>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }).join('');
}

async function displayTimeline() {
    try {
        const response = await fetch(`${GATEWAY_URL}/api/posts`);
        const posts = await response.json();
        
        // Agar database blank h toh premium high-quality placeholder layouts load karein automatically!
        if(posts.length === 0) {
            const beautifulPlaceholders = [
                {
                    _id: "placeholder1",
                    username: "Aadi_Foundation",
                    content: "🚀 Thrilled to announce the launch of our short-term remote internship onboarding tracks today! Emphasizing offline-first modular architectures. Welcome onboard interns!",
                    image: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80",
                    likes: ["Rohit_Sharma"],
                    comments: [{ username: "Rohit_Sharma", text: "Brilliant framework! Looking forward to contributing." }]
                },
                {
                    _id: "placeholder2",
                    username: "Rohit_Sharma",
                    content: "👨‍💻 Perfecting the smart medicine finder engine 'MediMap' layouts today. Integrating deep NLP pipelines for swift medicine identification lookups. What are you building?",
                    image: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=800&q=80",
                    likes: [],
                    comments: []
                }
            ];
            feedMount.innerHTML = renderPostsHTML(beautifulPlaceholders);
            return;
        }

        feedMount.innerHTML = renderPostsHTML(posts);
    } catch(e) {
        feedMount.innerHTML = `<p style='color:#ef4444; text-align:center; font-weight:600;'>Express Backend Offline! Please execute 'node server.js' inside terminal.</p>`;
    }
}

if(document.getElementById('btn-publish')) {
    document.getElementById('btn-publish').onclick = async () => {
        const content = document.getElementById('composer-text').value.trim();
        const image = document.getElementById('composer-img-url').value.trim();
        if(!content) return alert("Write description content first!");

        await fetch(`${GATEWAY_URL}/api/posts`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ username: activeUser, content, image })
        });
        document.getElementById('composer-text').value = '';
        document.getElementById('composer-img-url').value = '';
        displayTimeline();
    };
}

window.engageLike = async (id) => {
    if(id.startsWith("placeholder")) return alert("This is a live UI demo placeholder card!");
    if(!activeUser) return alert("Please Sign In first.");
    await fetch(`${GATEWAY_URL}/api/posts/${id}/like`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ username: activeUser })
    });
    displayTimeline();
};

window.engageComment = async (id) => {
    if(id.startsWith("placeholder")) return alert("This is a live UI demo placeholder card!");
    const inputField = document.getElementById(`field-${id}`);
    const text = inputField.value.trim();
    if(!text) return;

    await fetch(`${GATEWAY_URL}/api/posts/${id}/comment`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ username: activeUser, text })
    });
    inputField.value = '';
    displayTimeline();
};

window.engageFollow = async (target, button) => {
    if(!activeUser) return alert("Please Sign In first.");
    const res = await fetch(`${GATEWAY_URL}/api/user/${target}/follow`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ currentUser: activeUser })
    });
    if(res.ok) {
        const data = await res.json();
        button.innerHTML = data.followers.includes(activeUser) ? `<i class="fa-solid fa-user-check"></i> Following` : `<i class="fa-solid fa-user-plus"></i> Follow`;
        fetchProfileMetadata(activeUser);
    }
};

function logout() { localStorage.clear(); window.location.reload(); }
displayTimeline();