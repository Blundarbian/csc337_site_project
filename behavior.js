async function api(url, method = 'GET', data = null) {
    const token = localStorage.getItem('token');
    const options = {
        method: method,
        headers: { 'Content-Type': 'application/json' }
    };
    if (token) options.headers.Authorization = token;
    if (data) options.body = JSON.stringify(data);

    const response = await fetch(url, options);
    const result = await response.json();

    if (!response.ok)
        throw new Error(result.error);

    return result;
}

let allForums = [];
let allPosts = [];
let currentUser = null;

// user login / signup
document.addEventListener('DOMContentLoaded', function () {
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');

    if (loginForm) {
        loginForm.addEventListener('submit', async function (event) {
            event.preventDefault();

            const data = {
                email: loginForm.elements['email'].value,
                password: loginForm.elements['password'].value
            };

            try {
                const result = await api('/api/login', 'POST', data);
                localStorage.setItem('token', result.token);
                window.location.href = 'index.html';
            } catch (error) {
                document.getElementById('message').textContent = error.message;
            }
        });
    }

    if (signupForm) {
        signupForm.addEventListener('submit', async function (event) {
            event.preventDefault();

            const data = {
                username: signupForm.elements['username'].value,
                email: signupForm.elements['email'].value,
                password: signupForm.elements['password'].value,
                confirmPassword: signupForm.elements['confirmPassword'].value,
                adminCode: signupForm.elements['adminCode'].value
            };

            try {
                const result = await api('/api/register', 'POST', data);
                localStorage.setItem('token', result.token);
                window.location.href = 'index.html';
            } catch (error) {
                document.getElementById('message').textContent = error.message;
            }
        });
    }
});

// login info
async function loadProfile() {
    const result = await api('/api/me');
    const profile = document.getElementById('profile');

    currentUser = result.user;

    if (currentUser) {
        profile.textContent = 'Logged in as ' + currentUser.username;

        if (currentUser.role === 'admin') {
            profile.textContent += ' (Admin)';
        }

        document.getElementById('loginLink').hidden = true;
        document.getElementById('logoutLink').hidden = false;
        document.getElementById('postArea').hidden = false;
        document.getElementById('forumArea').hidden = currentUser.role !== 'admin';
    } else {
        profile.textContent = 'You are not logged in.';
        document.getElementById('loginLink').hidden = false;
        document.getElementById('logoutLink').hidden = true;
        document.getElementById('postArea').hidden = true;
        document.getElementById('forumArea').hidden = true;
    }
}

// Load the forums and posts.
async function loadNewsList() {
    const forumList = document.getElementById('forumList');
    const forumSelect = document.getElementById('postForum');

    allForums = await api('/api/forums');
    allPosts = await api('/api/posts');

    forumList.innerHTML = '';
    forumSelect.innerHTML = '';

    allForums.forEach(function (forum) {
        const item = document.createElement('div');
        const name = document.createElement('h3');
        const description = document.createElement('p');
        const visit = document.createElement('button');

        name.textContent = forum.name;
        description.textContent = forum.description;
        visit.textContent = 'Visit Forum';

        visit.addEventListener('click', function () {
            visitForum(forum._id);
        });

        item.appendChild(name);
        item.appendChild(description);
        item.appendChild(visit);

        if (currentUser && currentUser.role === 'admin') {
            const deleteButton = document.createElement('button');

            deleteButton.textContent = 'Delete Forum';

            deleteButton.addEventListener('click', async function () {
                if (confirm('Delete this forum and all its posts?')) {
                    try {
                        await api('/api/forums/' + forum._id, 'DELETE');
                        await loadNewsList();
                        showAllForums();
                    } catch (error) {
                        alert(error.message);
                    }
                }
            });

            item.appendChild(deleteButton);
        }

        forumList.appendChild(item);

        const option = document.createElement('option');
        option.value = forum._id;
        option.textContent = forum.name;
        forumSelect.appendChild(option);
    });

    displayRecentPosts();
}

// Display selected forum.
function visitForum(forumId) {
    const forum = allForums.find(function (item) {
        return item._id === forumId;
    });

    if (!forum)
        return;

    document.getElementById('forumList').hidden = true;
    document.getElementById('selectedForum').hidden = false;
    document.getElementById('selectedForumName').textContent = forum.name;
    document.getElementById('selectedForumDescription').textContent = forum.description;

    const forumPosts = document.getElementById('forumPosts');
    forumPosts.innerHTML = '';

    const matchingPosts = allPosts.filter(function (post) {
        return post.forum === forumId;
    });

    if (matchingPosts.length === 0) {
        forumPosts.textContent = 'There are no posts in this forum yet.';
    }

    matchingPosts.forEach(function (post) {
        const item = document.createElement('div');
        const title = document.createElement('h3');
        const details = document.createElement('p');
        const message = document.createElement('p');

        title.textContent = post.title;
        details.textContent = 'Posted by ' + post.authorName;
        message.textContent = post.message;

        item.appendChild(title);
        item.appendChild(details);
        item.appendChild(message);

        if (currentUser && currentUser.role === 'admin') {
            const deleteButton = document.createElement('button');

            deleteButton.textContent = 'Delete Post';

            deleteButton.addEventListener('click', function () {
                deletePost(post._id);
            });

            item.appendChild(deleteButton);
        }

        forumPosts.appendChild(item);
    });

    document.getElementById('postForum').value = forumId;
}

function showAllForums() {
    document.getElementById('selectedForum').hidden = true;
    document.getElementById('forumList').hidden = false;
}

function displayRecentPosts() {
    const postList = document.getElementById('newsList');
    postList.innerHTML = '';

    allPosts.slice(0, 10).forEach(function (post) {
        const item = document.createElement('div');
        const title = document.createElement('h3');
        const message = document.createElement('p');
        const details = document.createElement('p');

        title.textContent = post.title;
        message.textContent = post.message;
        details.textContent = 'Posted by ' + post.authorName + ' in ' + post.forumName;

        item.appendChild(title);
        item.appendChild(details);
        item.appendChild(message);

        if (currentUser && currentUser.role === 'admin') {
            const deleteButton = document.createElement('button');

            deleteButton.textContent = 'Delete Post';

            deleteButton.addEventListener('click', function () {
                deletePost(post._id);
            });

            item.appendChild(deleteButton);
        }

        postList.appendChild(item);
    });
}

async function deletePost(postId) {
    if (!confirm('Are you sure you want to delete this post?')) {
        return;
    }

    try {
        await api('/api/posts/' + postId, 'DELETE');
        await loadNewsList();
        const selectedForum = document.getElementById('selectedForum');

        if (!selectedForum.hidden) {
            const forum = allForums.find(function (item) {
                return item._id === document.getElementById('postForum').value;
            });

            if (forum)
                visitForum(forum._id);
        }
    } catch (error) {
        alert(error.message);
    }
}

// Create a post or forum.
document.addEventListener('DOMContentLoaded', function () {
    const postForm = document.getElementById('postForm');
    const forumForm = document.getElementById('forumForm');

    if (postForm) {
        postForm.addEventListener('submit', async function (event) {
            event.preventDefault();

            const forumId = postForm.elements['forumId'].value;

            try {
                await api('/api/posts', 'POST', {
                    title: postForm.elements['title'].value,
                    message: postForm.elements['message'].value,
                    forumId: forumId
                });

                postForm.reset();
                await loadNewsList();

                const selectedForum = document.getElementById('selectedForum');

                if (!selectedForum.hidden) {
                    visitForum(forumId);
                }
            } catch (error) {
                alert(error.message);
            }
        });
    }

    if (forumForm) {
        forumForm.addEventListener('submit', async function (event) {
            event.preventDefault();

            try {
                await api('/api/forums', 'POST', {
                    name: forumForm.elements['name'].value,
                    description: forumForm.elements['description'].value
                });

                forumForm.reset();
                await loadNewsList();
            } catch (error) {
                alert(error.message);
            }
        });
    }

    const logout = document.getElementById('logoutLink');

    if (logout) {
        logout.addEventListener('click', async function (event) {
            event.preventDefault();
            await api('/api/logout', 'POST');
            localStorage.removeItem('token');
            window.location.reload();
        });
    }

    const search = document.getElementById('search');

    if (search) {
        search.addEventListener('input', function () {
            const query = search.value.toLowerCase();

            const filteredPosts = allPosts.filter(function (post) {
                return post.title.toLowerCase().includes(query) ||
                    post.message.toLowerCase().includes(query) ||
                    post.forumName.toLowerCase().includes(query) ||
                    post.authorName.toLowerCase().includes(query);
            });

            const postList = document.getElementById('newsList');
            postList.innerHTML = '';

            filteredPosts.forEach(function (post) {
                const item = document.createElement('div');
                const title = document.createElement('h3');
                const details = document.createElement('p');
                const message = document.createElement('p');

                title.textContent = post.title;
                details.textContent = 'Posted by ' + post.authorName + ' in ' + post.forumName;
                message.textContent = post.message;

                item.appendChild(title);
                item.appendChild(details);
                item.appendChild(message);
                postList.appendChild(item);
            });
        });
    }
});

function searchForm() {
    document.getElementById('search').focus();
}

function loadColors() {
    let col = localStorage.getItem('backgroundCol');

    if (col === 'black')
        document.body.classList.add('dark-mode');
}

function toggleColors() {
    document.body.classList.toggle('dark-mode');

    let col = document.body.classList.contains('dark-mode') ? 'black' : 'white';
    localStorage.setItem('backgroundCol', col);
}
