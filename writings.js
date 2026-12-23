// Blog feed script for writings.html
// Reads posts from the posts/ folder (index.json lists the files).

const postsUrl = 'posts/';
const indexFile = 'posts/index.json';

let allPosts = [];
let hasError = false;

async function fetchPosts() {
  try {
    const response = await fetch(indexFile);
    if (!response.ok) throw new Error('Failed to load post index');

    const files = await response.json();
    if (!Array.isArray(files)) throw new Error('Invalid index');

    allPosts = files
      .filter((file) => typeof file === 'string' && file.endsWith('.html'))
      .map(async (file) => {
        const html = await (await fetch(postsUrl + file)).text();

        // Extract metadata from the post's article
        const dateMatch = html.match(/data-date="([^"]*)"/);
        const tagsMatch = html.match(/data-tags="([^"]*)"/);
        const title = dateMatch ? dateMatch[1] : file.replace(/\.html$/, '');
        const tags = tagsMatch
          ? tagsMatch[1].split(',').map((t) => t.trim()).filter(Boolean)
          : [];

        // Extract excerpt from the article body
        const bodyStart = html.indexOf('<body>');
        let excerpt = '';
        if (bodyStart !== -1) {
          const bodyContent = html.substring(bodyStart);
          const articleMatch = bodyContent.match(/<article[^>]*>([\s\S]*?)<\/article>/);
          if (articleMatch) excerpt = articleMatch[1];
        }

        return { title, date: dateMatch ? dateMatch[1] : title, tags, excerpt, file, html };
      });

    allPosts = await Promise.all(allPosts);
    renderPosts();
  } catch (error) {
    console.error('Error fetching posts:', error);
    hasError = true;
    document.getElementById('post-list').innerHTML =
      '<p style="text-align: center; color: rgba(255,255,255,0.6);">No posts found. Please add some HTML files to the /posts/ directory.</p>';
  }
}

function renderPosts() {
  if (!allPosts.length || hasError) return;

  const sorted = [...allPosts].sort((a, b) => a.date.localeCompare(b.date));
  const postList = document.getElementById('post-list');

  postList.innerHTML = sorted
    .map((post) => {
      const href = postsUrl + post.file;
      return (
        '<div class="post-card">' +
          '<a href="' + href + '" target="_blank" rel="noopener noreferrer">' +
            '<div class="post-date">' + formatDate(post.date) + '</div>' +
            '<h2 style="color: white;">' + escapeHtml(post.title) + '</h2>' +
            '<p style="color: rgba(255,255,255,0.8); line-height: 1.6;">' +
              escapeHtml(post.excerpt || post.html.substring(0, 150)) + '...</p>' +
          '</a>' +
        '</div>'
      );
    })
    .join('');
}

function formatDate(str) {
  const parts = str.split('-').map(Number);
  if (parts.length < 3) return str;
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return months[parts[1] - 1] + ' ' + parts[2] + ', ' + parts[0];
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Search functionality
const searchInput = document.getElementById('search-input');
if (searchInput) {
  searchInput.addEventListener('input', (e) => {
    const term = e.target.value.trim().toLowerCase();
    if (!term) {
      renderPosts();
      return;
    }

    const filtered = allPosts.filter((post) => {
      const matchesTitle = post.title.toLowerCase().includes(term);
      const matchesContent = post.excerpt && (
        post.excerpt.toLowerCase().includes(term) || post.html.toLowerCase().includes(term)
      );
      return matchesTitle || matchesContent;
    });

    const sorted = filtered.sort((a, b) => a.date.localeCompare(b.date));
    const postList = document.getElementById('post-list');

    postList.innerHTML = sorted.length
      ? sorted
          .map((post) => {
            const href = postsUrl + post.file;
            return (
              '<div class="post-card">' +
                '<a href="' + href + '" target="_blank" rel="noopener noreferrer">' +
                  '<div class="post-date">' + formatDate(post.date) + '</div>' +
                  '<h2 style="color: white;">' + escapeHtml(post.title) + '</h2>' +
                  '<p style="color: rgba(255,255,255,0.8); line-height: 1.6;">' +
                    escapeHtml(post.excerpt || post.html.substring(0, 150)) + '...</p>' +
                '</a>' +
              '</div>'
            );
          })
          .join('')
      : '<p style="text-align: center; color: rgba(255,255,255,0.6);">No posts found matching your search.</p>';
  });
}

fetchPosts();
