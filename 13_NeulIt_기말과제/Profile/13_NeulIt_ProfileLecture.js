let userData = {};
let currentUser = "neulit";


// User.json 로드
async function loadUser() {
    try {
        const res = await fetch("/13_NeulIt_User.json");
        userData = await res.json();

        userData.userId = "neulit";
        userData.name = userData.name || "늘잇";

    } catch (e) {
        console.error("User.json 로드 실패:", e);
    }
}


// 프로필 상단 정보 적용
function applyProfileHeader() {
    const idEl = document.querySelector(".profile-id");
    const nameEl = document.querySelector(".profile-name");

    if (idEl) idEl.textContent = "neulit";
    if (nameEl) nameEl.textContent = userData.name || "늘잇";
}


// localStorage 헬퍼
function loadArray(key) {
    return JSON.parse(localStorage.getItem(`${key}_neulit`) || "[]");
}

function saveArray(key, arr) {
    localStorage.setItem(`${key}_neulit`, JSON.stringify(arr));
}

function loadObject(key) {
    return JSON.parse(localStorage.getItem(`${key}_neulit`) || "{}");
}

function saveObject(key, obj) {
    localStorage.setItem(`${key}_neulit`, JSON.stringify(obj));
}


// 메인 로직
document.addEventListener("DOMContentLoaded", async () => {

    await loadUser();
    applyProfileHeader();

    // localStorage 데이터 불러오기
    const purchasedLocal = loadArray("purchased");
    const completedLocal = loadObject("completedLectures");
    const recentLocal = loadArray("recentLectures");

    // JSON + local 병합
    const purchased = Array.from(
        new Set([...(userData.purchased || []), ...purchasedLocal])
    );

    const completedStore = {
        ...(userData.completedLectures || {}),
        ...(completedLocal || {})
    };

    const recent = [...recentLocal];

    // DOM 요소 가져오기
    const lectureList = document.querySelector(".lecture-list");
    const certificateList = document.querySelector(".certificate-list");
    const statusContainer = document.querySelector(".profile-status");
    const sortContainer = document.querySelector(".lecture-dropdown");

    const btnStudying = document.querySelector(".status-btn:nth-child(1)");
    const btnCompleted = document.querySelector(".status-btn:nth-child(2)");
    const sortSelect = document.getElementById("sortSelect");

    const tabBtns = document.querySelectorAll(".profile-tabs .tab-btn");


    // URL 파라미터에 따라 탭 유지
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab");

    function activateTab(tab) {
        tabBtns.forEach(btn => btn.classList.remove("active"));

        if (tab === "certificate") {
            tabBtns[1].classList.add("active");
            renderCertificates();
        } else {
            tabBtns[0].classList.add("active");
            renderLectures("studying");
        }
    }

    activateTab(tabParam);


    // 완강률 계산
    function getRate(courseId) {
        const c = allCourses[courseId];
        if (!c) return 0;

        const doneMap = completedStore[courseId] || {};

        const lectures = c.sections.flatMap(s => s.lectures);
        const total = lectures.length;
        const completed = lectures.filter(lec => doneMap[lec.lectureId]).length;

        return Math.floor((completed / total) * 100);
    }


    // 정렬
    function sortCourses(list, type) {
        if (type === "latest") {
            return list.sort((a, b) => {
                const A = recent.find(r => r.courseId == a);
                const B = recent.find(r => r.courseId == b);

                if (!A && !B) return 0;
                if (!A) return 1;
                if (!B) return -1;

                return new Date(B.lastPlayed) - new Date(A.lastPlayed);
            });
        }

        if (type === "rate") {
            return list.sort((a, b) => getRate(b) - getRate(a));
        }

        return list;
    }


    // 강의 목록 렌더링
    function renderLectures(mode) {

        lectureList.style.display = "block";
        certificateList.style.display = "none";

        statusContainer.style.display = "flex";
        sortContainer.style.display = mode === "completed" ? "none" : "block";

        lectureList.innerHTML = "";

        if (purchased.length === 0) {
            lectureList.innerHTML = `<p style="color:#777;">구매한 강의가 없습니다.</p>`;
            return;
        }

        let list = sortCourses([...purchased], sortSelect.value);

        let count = 0;

        list.forEach(id => {
            const c = allCourses[id];
            if (!c) return;

            const rate = getRate(id);

            if (mode === "studying" && rate === 100) return;
            if (mode === "completed" && rate < 100) return;

            count++;

            const card = document.createElement("a");
            card.href = `../Player/13_NeulIt_Player.html?courseId=${id}`;
            card.className = "card-link";

            lectureList.appendChild(card);

            card.innerHTML = `
                <div class="lecture-card">
                    <img src="${c.thumbnail}" class="lecture-thumb">
                    <div class="lecture-info">
                        <h3 class="lecture-title">${c.title}</h3>
                        <p class="lecture-author">${c.instructor} | 무제한 수강</p>
                        <div class="lecture-progress">
                            <div class="progress-bar" style="width:${rate}%"></div>
                        </div>
                        <p class="lecture-status">${rate}% 완료</p>
                    </div>
                </div>
            `;
        });

        if (count === 0) {
            lectureList.innerHTML =
                `<p style="color:#777;">${
                    mode === "studying" ? "학습 중인 강의가 없습니다." : "수료한 강의가 없습니다."
                }</p>`;
        }
    }


    // 수료증 렌더링
    function renderCertificates() {

        lectureList.style.display = "none";
        certificateList.style.display = "block";

        statusContainer.style.display = "none";
        sortContainer.style.display = "none";

        const box = document.querySelector(".certificate-list");
        box.innerHTML = "";

        const completedCourses = purchased.filter(id => {
            const c = allCourses[id];
            if (!c) return false;

            const doneMap = completedStore[id] || {};
            const total = c.sections.reduce((sum, s) => sum + s.lectures.length, 0);
            const done = Object.values(doneMap).filter(v => v).length;

            return total === done;
        });

        if (completedCourses.length === 0) {
            box.innerHTML = `<p style="color:#777;">아직 수료한 강의가 없습니다.</p>`;
            return;
        }

        completedCourses.forEach(id => {
            const c = allCourses[id];

            box.innerHTML += `
                <div class="cert-card">
                    <img src="${c.thumbnail}">
                    <div class="cert-info">
                        <p class="cert-title">${c.title}</p>
                        <p class="cert-instructor">${c.instructor}</p>
                    </div>
                    <button class="cert-btn" data-id="${id}">수료증 발급</button>
                </div>
            `;
        });
    }


    // 탭 버튼 이벤트
    tabBtns[0].addEventListener("click", () => activateTab("studying"));
    tabBtns[1].addEventListener("click", () => activateTab("certificate"));

    btnStudying.addEventListener("click", () => {
        renderLectures("studying");
    
        document.querySelectorAll(".status-btn").forEach(btn => btn.classList.remove("active"));
        btnStudying.classList.add("active");
    });
    
    btnCompleted.addEventListener("click", () => {
        renderLectures("completed");
    
        document.querySelectorAll(".status-btn").forEach(btn => btn.classList.remove("active"));
        btnCompleted.classList.add("active");
    });
    

    if (sortSelect) {
        sortSelect.addEventListener("change", () => {
            renderLectures("studying");
        });
    }
});

/* -----------------------------------------
   수료증 PDF 발급 기능
----------------------------------------- */

document.addEventListener("click", (e) => {
    if (!e.target.classList.contains("cert-btn")) return;

    const courseId = e.target.dataset.id;
    const c = allCourses[courseId];

    // PDF HTML template
    const html = `
        <div id="certificatePDF" style="
            width: 794px;
            height: 1123px;
            padding: 80px 70px;
            box-sizing: border-box;
            font-family: 'Pretendard', sans-serif;
            color: #222;
            background: #ffffff;
            display: flex;
            flex-direction: column;
        ">
            <div style="
                width:100%;
                height: 70px;
                background: linear-gradient(90deg, #EC8201, #FF9F43);
                border-radius: 10px;
                margin-bottom: 50px;
                display: flex;
                align-items: center;
                padding-left: 30px;
                color: white;
                font-size: 26px;
                font-weight: 700;
            ">
                NeulIt Certificate
            </div>

            <br><br>

            <h1 style="text-align:center; font-size:40px; font-weight:800; margin: 30px 0 20px;">수료증</h1>

            <br>

            <p style="text-align:center; font-size:18px; color:#555; margin-bottom:50px;">
                본 학습자는 아래 교육 과정을 성공적으로 수료하였음을 인증합니다.
            </p>

            <br><br>

            <h2 style="text-align:center; font-size:30px; font-weight:700; margin-bottom:25px;">
                ${c.title}
            </h2>

            <p style="text-align:center; font-size:22px; font-weight:600; color:#EC8201; margin-bottom:220px;">
                강사: ${c.instructor}
            </p>

            <br><br><br><br><br>

            <div style="width:100%; display:flex; justify-content:center; margin-bottom:40px;">
                <div style="border-top:2px solid #EC8201; width:260px; padding-top:10px; text-align:center; font-size:18px; color:#222; font-weight:600;">
                    NeulIt
                </div>
            </div>

            <p style="text-align:center; font-size:14px; color:#AAA; margin-top:auto;">
                © NeulIt. All rights reserved.
            </p>
        </div>
    `;

    // PDF 생성용 임시 DOM 추가
    const temp = document.createElement("div");
    temp.innerHTML = html;
    document.body.appendChild(temp);

    const target = temp.querySelector("#certificatePDF");

    // PDF 변환
    html2canvas(target, { scale: 2 }).then(canvas => {
        const img = canvas.toDataURL("image/png");
        const pdf = new jspdf.jsPDF("p", "mm", "a4");

        const width = 210;
        const height = canvas.height * (210 / canvas.width);

        pdf.addImage(img, "PNG", 0, 0, width, height);
        pdf.save(`${c.title}_수료증.pdf`);

        temp.remove();
    });
});
