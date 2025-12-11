const FIXED_USER = {
    username: "neulit",
    name: "늘잇"
};

function loadCurrentUser() {
    return FIXED_USER;
}

// JSON 파일 로드
async function loadJsonPosts() {
    try {
        const res = await fetch("./13_NeulIt_Community.json");
        const data = await res.json();
        return data.posts || [];
    } catch (e) {
        console.error("13_NeulIt_Community.json 로드 실패:", e);
        return [];
    }
}

// localStorage 게시글 로드
function loadLocalPosts() {
    try {
        return JSON.parse(localStorage.getItem("communityPosts")) || [];
    } catch {
        return [];
    }
}

// 삭제된 글
function loadDeletedPosts() {
    try {
        return JSON.parse(localStorage.getItem("deletedPosts")) || [];
    } catch {
        return [];
    }
}

// JSON + LocalStorage 병합
function mergePosts(jsonPosts, localPosts) {
    const map = new Map();
    jsonPosts.forEach(p => map.set(p.id, p));
    localPosts.forEach(p => map.set(p.id, p));
    return Array.from(map.values());
}

// 게시글 HTML 생성
function createPostElement(post) {
    const commentCount = post.comments?.length || 0; 
    
    const statusClass = post.status === "해결됨" ? "resolved" : "unresolved";
    const tagsHtml = (post.tags || [])
        .map(t => `<span class="tag-item">${t}</span>`)
        .join("");

    return `
        <article class="post-item" data-id="${post.id}">
            <a href="#" class="post-link" onclick="savePostId(${post.id})">

                <div class="post-meta">
                    <span class="status ${statusClass}">${post.status}</span>
                    <h4>${post.title}</h4>
                </div>

                <p class="post-description">
                    ${post.content.substring(0, 100)}...
                </p>

                <div class="post-tags">
                    ${tagsHtml}
                </div>

                <div class="post-info">
                    <span class="author">${post.author}</span>
                    <span class="time">${post.time}</span>
                    <span class="likes">👍 ${post.likes}</span>
                    <span class="views">👁️ ${post.views}</span>
                </div>

            </a>
        </article>
    `;
}

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

async function renderPosts(filterType = "new", searchText = "") {
    const container = document.getElementById("post-list");

    const user = loadCurrentUser();  
    
    const jsonPosts = await loadJsonPosts();
    const localPosts = loadLocalPosts();
    const deleted = loadDeletedPosts();

    let posts = mergePosts(jsonPosts, localPosts);

    posts = posts.filter(p => !deleted.includes(p.id));

    // 검색어 필터링 
    const search = searchText.toLowerCase().trim();
    if (search) {
        posts = posts.filter(post => 
            post.title.toLowerCase().includes(search) || 
            post.content.toLowerCase().includes(search)
        );
    }
    
    if (filterType === "new") {
        posts.sort((a, b) => b.id - a.id);
    } else if (filterType === "correctly" || filterType === "comment") {
        posts = shuffleArray(posts);
    } 

    if (posts.length === 0) {
        container.innerHTML = `<p style="text-align: center; padding: 50px; color: #555;">검색 결과가 없습니다. 다른 검색어를 시도해 보세요.</p>`;
        return;
    }

    container.innerHTML = posts.map(p => createPostElement(p)).join("");
}

function savePostId(id) {
    localStorage.setItem("selectedPostId", id);
    window.location.href = "13_NeulIt_CommunityDetail.html";
}
window.savePostId = savePostId;

window.addEventListener("load", () => {
    let currentFilter = "new";
    let currentSearchText = "";

    const updatePosts = () => {
        renderPosts(currentFilter, currentSearchText);
    };
    
    updatePosts(); 

// 필터 버튼 이벤트 리스너 ---
    const filterRadios = document.querySelectorAll('.filter-options input[type="radio"]');
    filterRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            currentFilter = e.target.value;
            updatePosts();
        });
    });

// 검색 버튼 이벤트 리스너 ---
    const searchButton = document.querySelector(".search-button");
    const searchInput = document.querySelector(".search-text");

    const performSearch = () => {
        currentSearchText = searchInput.value;
        currentFilter = document.querySelector('.filter-options input[name="filter"]:checked').value;
        updatePosts();
    };

    searchButton.addEventListener("click", performSearch);
    searchInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
            performSearch();
        }
    });
});