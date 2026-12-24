document.addEventListener("DOMContentLoaded", () => {
    const currentPage = window.location.pathname.split("/").pop() || "index.html";
    const API_URL = `${window.location.origin}/api`;
    const token = localStorage.getItem("inkspace_token") ||
        sessionStorage.getItem("inkspace_token");
    const storedUser = localStorage.getItem("inkspace_user") ||
        sessionStorage.getItem("inkspace_user");
    let currentUser = null;

    try {
        currentUser = storedUser ? JSON.parse(storedUser) : null;
    } catch {
        currentUser = null;
    }

    async function api(path, options = {}) {
        const headers = { ...(options.headers || {}) };
        if (options.body) {
            headers["Content-Type"] = "application/json";
        }
        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }

        const response = await fetch(`${API_URL}${path}`, { ...options, headers });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw new Error(data.message || "The request could not be completed.");
        }
        return data;
    }

    function saveSession(session, remember) {
        clearSession();
        const storage = remember ? localStorage : sessionStorage;
        storage.setItem("inkspace_token", session.token);
        storage.setItem("inkspace_user", JSON.stringify(session.user));
    }

    function clearSession() {
        localStorage.removeItem("inkspace_token");
        localStorage.removeItem("inkspace_user");
        sessionStorage.removeItem("inkspace_token");
        sessionStorage.removeItem("inkspace_user");
    }

    function setBusy(button, busy, busyText) {
        if (!button) return;
        if (busy) {
            button.dataset.originalText = button.textContent;
            button.textContent = busyText;
            button.disabled = true;
        } else {
            button.textContent = button.dataset.originalText || button.textContent;
            button.disabled = false;
        }
    }

    function escapeHTML(value) {
        return String(value || "")
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;")
            .replaceAll("'", "&#039;");
    }

    document.querySelectorAll("nav a").forEach((link) => {
        const linkPage = link.getAttribute("href");

        if (linkPage === currentPage) {
            link.setAttribute("aria-current", "page");
        }
    });

    const nav = document.querySelector("body > header nav");
    if (nav && currentUser) {
        nav.querySelector('a[href="login.html"]')?.remove();
        nav.querySelector('a[href="register.html"]')?.remove();
        const logoutLink = document.createElement("a");
        logoutLink.href = "#";
        logoutLink.textContent = "Logout";
        logoutLink.addEventListener("click", (event) => {
            event.preventDefault();
            clearSession();
            window.location.href = "index.html";
        });
        nav.appendChild(logoutLink);
    }

    const hero = document.querySelector(".hero");
    const blogCards = document.querySelectorAll(".blog-card");

    if (hero) {
        hero.animate(
            [
                { opacity: 0, transform: "translateY(18px)" },
                { opacity: 1, transform: "translateY(0)" }
            ],
            {
                duration: 600,
                easing: "ease-out"
            }
        );
    }

    blogCards.forEach((card, index) => {
        card.animate(
            [
                { opacity: 0, transform: "translateY(16px)" },
                { opacity: 1, transform: "translateY(0)" }
            ],
            {
                duration: 500,
                delay: 150 + index * 100,
                easing: "ease-out",
                fill: "both"
            }
        );
    });

    document.querySelectorAll('a[href^="#"]').forEach((link) => {
        link.addEventListener("click", (event) => {
            const target = document.querySelector(link.hash);

            if (target) {
                event.preventDefault();
                target.scrollIntoView({ behavior: "smooth" });
            }
        });
    });

    if (document.querySelector(".blogs")) {
        api("/blogs")
            .then((blogs) => {
                const container = document.querySelector(".blogs");
                const list = container.querySelector(".blog-card")?.parentElement;
                if (!list) return;
                list.querySelectorAll(".blog-card").forEach((card) => card.remove());

                if (!blogs.length) {
                    list.insertAdjacentHTML("beforeend",
                        '<p class="blog-empty">No published stories yet. Be the first to write one.</p>');
                    return;
                }

                blogs.forEach((blog) => {
                    const card = document.createElement("article");
                    card.className = "blog-card";
                    card.innerHTML = `
                        <h3><a class="blog-title-link" href="blog.html?id=${encodeURIComponent(blog._id)}">${escapeHTML(blog.title)}</a></h3>
                        <p>${escapeHTML(blog.excerpt || "Read this story on InkSpace.")}</p>
                        <p class="blog-meta">${escapeHTML(blog.category)} · ${escapeHTML(blog.author?.name || "InkSpace writer")}</p>`;
                    list.appendChild(card);
                });
            })
            .catch((error) => {
                const container = document.querySelector(".blogs");
                container.insertAdjacentHTML("beforeend",
                    `<p class="blog-empty">${escapeHTML(error.message)}</p>`);
            });
    }

    if (document.querySelector(".article")) {
        const id = new URLSearchParams(window.location.search).get("id");
        if (id) {
            api(`/blogs/${id}`)
                .then((blog) => {
                    document.title = `${blog.title} - InkSpace`;
                    document.querySelector(".article-category").textContent = blog.category || "Other";
                    document.querySelector(".article-header h1").textContent = blog.title;
                    document.querySelector(".article-deck").textContent =
                        blog.excerpt || "A story published on InkSpace.";
                    document.querySelector(".author-name").textContent =
                        blog.author?.name || "InkSpace writer";
                    document.querySelector(".article-date").textContent =
                        new Date(blog.createdAt).toLocaleDateString();
                    document.querySelector(".article-content").innerHTML =
                        String(blog.content).split(/\n\s*\n/)
                            .filter(Boolean)
                            .map((paragraph) => `<p>${escapeHTML(paragraph).replaceAll("\n", "<br>")}</p>`)
                            .join("");
                })
                .catch((error) => {
                    document.querySelector(".article").innerHTML =
                        `<h1>Story unavailable</h1><p>${escapeHTML(error.message)}</p>`;
                });
        }
    }

    if (document.querySelector(".dashboard")) {
        if (!token) {
            window.location.href = "login.html";
        } else {
            document.querySelector(".dashboard-heading h2").textContent =
                `Welcome back, ${currentUser?.name || "Writer"}`;

            api("/blogs/mine")
                .then((blogs) => {
                    const statCards = document.querySelectorAll(".stat-card strong");

                    const list = document.querySelector(".post-list");
                    const updateStats = () => {
                        if (statCards[0]) {
                            statCards[0].textContent =
                                blogs.filter((blog) => blog.status === "published").length;
                        }
                        if (statCards[1]) {
                            statCards[1].textContent =
                                blogs.filter((blog) => blog.status === "draft").length;
                        }
                        if (statCards[2]) statCards[2].textContent = "—";
                    };
                    updateStats();
                    list.innerHTML = "";
                    if (!blogs.length) {
                        list.innerHTML =
                            '<p>No posts yet. <a href="create-blog.html">Create your first story</a>.</p>';
                        return;
                    }

                    blogs.forEach((blog) => {
                        const row = document.createElement("article");
                        row.className = "post-row";
                        row.innerHTML = `
                            <div>
                                <h4>${escapeHTML(blog.title)}</h4>
                                <p>${escapeHTML(blog.excerpt || "No description")}</p>
                            </div>
                            <span class="post-status ${blog.status}">${blog.status === "published" ? "Published" : "Draft"}</span>
                            <a class="post-action" href="create-blog.html?id=${encodeURIComponent(blog._id)}" aria-label="Edit ${escapeHTML(blog.title)}">Edit</a>
                            <button type="button" class="post-action delete-post" data-id="${escapeHTML(blog._id)}" aria-label="Delete ${escapeHTML(blog.title)}">Delete</button>`;
                        list.appendChild(row);
                    });

                    list.querySelectorAll(".delete-post").forEach((button) => {
                        button.addEventListener("click", async () => {
                            if (!window.confirm("Delete this post?")) return;
                            try {
                                await api(`/blogs/${button.dataset.id}`, { method: "DELETE" });
                                button.closest(".post-row").remove();
                                const blogIndex = blogs.findIndex(
                                    (blog) => blog._id === button.dataset.id
                                );
                                if (blogIndex !== -1) blogs.splice(blogIndex, 1);
                                updateStats();
                                if (!blogs.length) {
                                    list.innerHTML =
                                        '<p>No posts yet. <a href="create-blog.html">Create your first story</a>.</p>';
                                }
                            } catch (error) {
                                window.alert(error.message);
                            }
                        });
                    });
                })
                .catch((error) => {
                    const list = document.querySelector(".post-list");
                    list.innerHTML = `<p>${escapeHTML(error.message)}</p>`;
                    if (error.message.toLowerCase().includes("expired") ||
                        error.message.toLowerCase().includes("sign in")) {
                        clearSession();
                        window.location.href = "login.html";
                    }
                });
        }
    }

    const loginForm = document.querySelector("#login-form");
    if (loginForm) {
        loginForm.addEventListener("submit", async (event) => {
            event.preventDefault();
            const message = document.querySelector("#form-message");
            const button = loginForm.querySelector("button");
            const email = loginForm.querySelector("#email").value;
            const password = loginForm.querySelector("#password").value;

            try {
                setBusy(button, true, "Logging in...");
                const session = await api("/auth/login", {
                    method: "POST",
                    body: JSON.stringify({ email, password })
                });
                saveSession(session, loginForm.querySelector("#remember-me").checked);
                message.textContent = "Login successful.";
                window.location.href = "dashboard.html";
            } catch (error) {
                message.textContent = error.message;
            } finally {
                setBusy(button, false);
            }
        });

        document.querySelector(".forgot-link")?.addEventListener("click", (event) => {
            event.preventDefault();
            document.querySelector("#form-message").textContent =
                "Password recovery is not configured yet.";
        });
    }

    const registerForm = document.querySelector("#register-form");
    if (registerForm) {
        registerForm.addEventListener("submit", async (event) => {
            event.preventDefault();

            const password = document.querySelector("#password");
            const confirmPassword = document.querySelector("#confirm-password");
            const message = document.querySelector("#register-message");

            if (password.value !== confirmPassword.value) {
                confirmPassword.setCustomValidity("Passwords do not match.");
                confirmPassword.reportValidity();
                return;
            }

            confirmPassword.setCustomValidity("");
            const button = registerForm.querySelector("button");
            try {
                setBusy(button, true, "Creating account...");
                const session = await api("/auth/register", {
                    method: "POST",
                    body: JSON.stringify({
                        name: registerForm.querySelector("#name").value,
                        email: registerForm.querySelector("#email").value,
                        password: password.value
                    })
                });
                saveSession(session, true);
                message.textContent = "Account created successfully.";
                window.location.href = "dashboard.html";
            } catch (error) {
                message.textContent = error.message;
            } finally {
                setBusy(button, false);
            }
        });
    }

    const blogForm = document.querySelector("#blog-form");
    if (blogForm) {
        if (!token) {
            window.location.href = "login.html";
            return;
        }

        const titleInput = document.querySelector("#blog-title");
        const excerptInput = document.querySelector("#blog-excerpt");
        const contentInput = document.querySelector("#blog-content");
        const previewTitle = document.querySelector("#preview-title");
        const previewExcerpt = document.querySelector("#preview-excerpt");
        const wordCount = document.querySelector("#word-count");
        const editorMessage = document.querySelector("#editor-message");
        const categoryInput = document.querySelector("#blog-category");
        const coverImageInput = document.querySelector("#cover-image");
        const draftFields = ["blog-title", "blog-excerpt", "blog-content", "blog-category", "cover-image"];
        const editId = new URLSearchParams(window.location.search).get("id");
        const draftKey = typeof currentUser?.id === "string"
            ? `inkspace-blog-draft-${currentUser.id}-${editId || "new"}`
            : null;

        function restoreLocalDraft() {
            if (!draftKey) return;
            try {
                draftFields.forEach((id) => {
                    const value = localStorage.getItem(`${draftKey}-${id}`);
                    if (value !== null) {
                        document.querySelector(`#${id}`).value = value;
                    }
                });
            } catch (error) {
                editorMessage.textContent = "Unable to load the saved draft from this browser.";
                console.error("Could not load InkSpace draft:", error);
            }
        }

        async function saveBlog(status, button) {
            const payload = {
                title: titleInput.value.trim(),
                excerpt: excerptInput.value.trim(),
                content: contentInput.value.trim(),
                status
            };
            if (categoryInput.value) payload.category = categoryInput.value;
            if (coverImageInput.value.trim()) payload.coverImage = coverImageInput.value.trim();

            if (!payload.title || !payload.content) {
                throw new Error("A title and story are required.");
            }

            setBusy(button, true, status === "draft" ? "Saving..." : "Publishing...");
            const path = editId ? `/blogs/${editId}` : "/blogs";
            return api(path, {
                method: editId ? "PATCH" : "POST",
                body: JSON.stringify(payload)
            });
        }

        if (editId) {
            api(`/blogs/mine`)
                .then((blogs) => {
                    const blog = blogs.find((item) => item._id === editId);
                    if (!blog) throw new Error("This post could not be found.");
                    titleInput.value = blog.title || "";
                    excerptInput.value = blog.excerpt || "";
                    contentInput.value = blog.content || "";
                    categoryInput.value = blog.category || "";
                    coverImageInput.value = blog.coverImage || "";
                    restoreLocalDraft();
                    titleInput.dispatchEvent(new Event("input"));
                    excerptInput.dispatchEvent(new Event("input"));
                    contentInput.dispatchEvent(new Event("input"));
                })
                .catch((error) => {
                    editorMessage.textContent = error.message;
                });
        }

        if (!editId) restoreLocalDraft();

        titleInput.addEventListener("input", () => {
            previewTitle.textContent = titleInput.value.trim() || "Your story title";
        });

        excerptInput.addEventListener("input", () => {
            previewExcerpt.textContent = excerptInput.value.trim() || "Your short description will appear here as a preview.";
        });

        contentInput.addEventListener("input", () => {
            const words = contentInput.value.trim().split(/\s+/).filter(Boolean);
            wordCount.textContent = words.length;
        });

        titleInput.dispatchEvent(new Event("input"));
        excerptInput.dispatchEvent(new Event("input"));
        contentInput.dispatchEvent(new Event("input"));

        blogForm.addEventListener("submit", async (event) => {
            event.preventDefault();
            const button = blogForm.querySelector(".publish-button");
            try {
                await saveBlog("published", button);
                if (draftKey) {
                    draftFields.forEach((id) => localStorage.removeItem(`${draftKey}-${id}`));
                }
                editorMessage.textContent = "Story published successfully.";
                window.location.href = "dashboard.html";
            } catch (error) {
                editorMessage.textContent = error.message;
            } finally {
                setBusy(button, false);
            }
        });

        document.querySelector(".save-draft-button").addEventListener("click", async (event) => {
            const button = event.currentTarget;
            try {
                if (draftKey) {
                    draftFields.forEach((id) => {
                        localStorage.setItem(`${draftKey}-${id}`, document.querySelector(`#${id}`).value);
                    });
                }
                await saveBlog("draft", button);
                editorMessage.textContent = "Draft saved.";
            } catch (error) {
                editorMessage.textContent = error.message;
            } finally {
                setBusy(button, false);
            }
        });
    }
});