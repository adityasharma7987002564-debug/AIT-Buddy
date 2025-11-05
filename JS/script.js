// ==================== Global Variables ====================
let listings = [];
let users = [];
let currentUser = null;

// ==================== Initialize ====================
document.addEventListener('DOMContentLoaded', function() {
  initializeApp();
  updateAuthUI();
  
  // Logout functionality
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', handleLogout);
  }
});

function initializeApp() {
  // Load data from localStorage
  loadListings();
  loadUsers();
  loadCurrentUser();
  
  // Create sample data if empty
  if (listings.length === 0) {
    createSampleData();
  }
}

// ==================== Data Management ====================
function loadListings() {
  const stored = localStorage.getItem('aitBuddyListings');
  listings = stored ? JSON.parse(stored) : [];
}

function saveListings() {
  localStorage.setItem('aitBuddyListings', JSON.stringify(listings));
}

function loadUsers() {
  const stored = localStorage.getItem('aitBuddyUsers');
  users = stored ? JSON.parse(stored) : [];
}

function saveUsers() {
  localStorage.setItem('aitBuddyUsers', JSON.stringify(users));
}

function loadCurrentUser() {
  const stored = localStorage.getItem('aitBuddyCurrentUser');
  currentUser = stored ? JSON.parse(stored) : null;
}

function saveCurrentUser(user) {
  currentUser = user;
  localStorage.setItem('aitBuddyCurrentUser', JSON.stringify(user));
}

function getCurrentUser() {
  return currentUser;
}

// ==================== Authentication ====================
function handleLogin() {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  
  if (!email || !password) {
    showAlert('Please fill in all fields', 'danger');
    return;
  }
  
  const user = users.find(u => u.email === email && u.password === password);
  
  if (user) {
    saveCurrentUser(user);
    showAlert('Login successful!', 'success');
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 1000);
  } else {
    showAlert('Invalid email or password', 'danger');
  }
}

function handleSignup() {
  const name = document.getElementById('signupName').value.trim();
  const email = document.getElementById('signupEmail').value.trim();
  const branch = document.getElementById('signupBranch').value;
  const year = document.getElementById('signupYear').value;
  const password = document.getElementById('signupPassword').value;
  const confirmPassword = document.getElementById('signupPasswordConfirm').value;
  
  if (!name || !email || !password || !confirmPassword) {
    showAlert('Please fill in all required fields', 'danger');
    return;
  }
  
  if (password !== confirmPassword) {
    showAlert('Passwords do not match', 'danger');
    return;
  }
  
  if (users.find(u => u.email === email)) {
    showAlert('Email already registered', 'danger');
    return;
  }
  
  const newUser = {
    id: Date.now(),
    name,
    email,
    branch,
    year,
    password,
    createdAt: new Date().toISOString()
  };
  
  users.push(newUser);
  saveUsers();
  
  showAlert('Account created successfully! Please login.', 'success');
  
  setTimeout(() => {
    const modal = bootstrap.Modal.getInstance(document.getElementById('signupModal'));
    modal.hide();
    document.getElementById('signupForm').reset();
  }, 1500);
}

function handleLogout() {
  localStorage.removeItem('aitBuddyCurrentUser');
  currentUser = null;
  showAlert('Logged out successfully', 'success');
  setTimeout(() => {
    window.location.href = 'index.html';
  }, 1000);
}

function updateAuthUI() {
  const authNav = document.getElementById('authNav');
  const userNav = document.getElementById('userNav');
  const userName = document.getElementById('userName');
  
  if (currentUser) {
    if (authNav) authNav.classList.add('d-none');
    if (userNav) userNav.classList.remove('d-none');
    if (userName) userName.textContent = currentUser.name.split(' ')[0];
  } else {
    if (authNav) authNav.classList.remove('d-none');
    if (userNav) userNav.classList.add('d-none');
  }
}

// ==================== Listings Management ====================
function createListing() {
  if (!currentUser) {
    showAlert('Please login to create a listing', 'warning');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 1500);
    return;
  }
  
  const category = document.getElementById('category').value;
  const title = document.getElementById('title').value.trim();
  const description = document.getElementById('description').value.trim();
  const contactName = document.getElementById('contactName').value.trim();
  const contactInfo = document.getElementById('contactInfo').value.trim();
  const tags = document.getElementById('tags').value.trim();
  
  if (!category || !title || !description || !contactName || !contactInfo) {
    showAlert('Please fill in all required fields', 'danger');
    return;
  }
  
  const newListing = {
    id: Date.now(),
    category,
    title,
    description,
    contactName,
    contactInfo,
    tags: tags ? tags.split(',').map(t => t.trim()) : [],
    userId: currentUser.id,
    userEmail: currentUser.email,
    createdAt: new Date().toISOString()
  };
  
  listings.unshift(newListing);
  saveListings();
  
  document.getElementById('postForm').reset();
  
  const modal = new bootstrap.Modal(document.getElementById('successModal'));
  modal.show();
}

function deleteListing(id) {
  if (confirm('Are you sure you want to delete this listing?')) {
    listings = listings.filter(l => l.id !== id);
    saveListings();
    showAlert('Listing deleted successfully', 'success');
    
    if (window.location.pathname.includes('profile.html')) {
      loadUserProfile();
    } else {
      loadAllListings();
    }
  }
}

function loadRecentListings() {
  const container = document.getElementById('recentListings');
  if (!container) return;
  
  const recentListings = listings.slice(0, 3);
  
  if (recentListings.length === 0) {
    container.innerHTML = `
      <div class="col-12 text-center py-5">
        <i class="fas fa-inbox fa-4x text-muted mb-3"></i>
        <h4>No listings yet</h4>
        <p class="text-muted">Be the first to create a listing!</p>
        <a href="post.html" class="btn btn-primary">Create Listing</a>
      </div>
    `;
    return;
  }
  
  container.innerHTML = recentListings.map(listing => createListingCard(listing)).join('');
}

function loadAllListings() {
  const container = document.getElementById('listingsContainer');
  const countElement = document.getElementById('listingsCount');
  const noResults = document.getElementById('noResults');
  
  if (!container) return;
  
  let filtered = [...listings];
  
  // Apply filters
  const searchTerm = document.getElementById('searchInput')?.value.toLowerCase() || '';
  const categoryFilter = document.getElementById('categoryFilter')?.value || '';
  const sortFilter = document.getElementById('sortFilter')?.value || 'newest';
  
  if (searchTerm) {
    filtered = filtered.filter(l => 
      l.title.toLowerCase().includes(searchTerm) ||
      l.description.toLowerCase().includes(searchTerm) ||
      l.tags.some(tag => tag.toLowerCase().includes(searchTerm))
    );
  }
  
  if (categoryFilter) {
    filtered = filtered.filter(l => l.category === categoryFilter);
  }
  
  if (sortFilter === 'oldest') {
    filtered.reverse();
  }
  
  if (countElement) {
    countElement.textContent = `${filtered.length} Listing${filtered.length !== 1 ? 's' : ''} Found`;
  }
  
  if (filtered.length === 0) {
    container.innerHTML = '';
    if (noResults) noResults.classList.remove('d-none');
  } else {
    if (noResults) noResults.classList.add('d-none');
    container.innerHTML = filtered.map(listing => createListingCard(listing)).join('');
  }
}

function filterListings() {
  loadAllListings();
}

function createListingCard(listing) {
  const date = new Date(listing.createdAt);
  const timeAgo = getTimeAgo(date);
  
  const canDelete = currentUser && currentUser.id === listing.userId;
  
  return `
    <div class="col-md-6 col-lg-4">
      <div class="listing-card">
        <span class="listing-category category-${listing.category}">
          ${getCategoryIcon(listing.category)} ${getCategoryName(listing.category)}
        </span>
        ${canDelete ? `<button class="delete-listing-btn" onclick="deleteListing(${listing.id})" title="Delete"><i class="fas fa-times"></i></button>` : ''}
        <h5>${listing.title}</h5>
        <p>${truncateText(listing.description, 100)}</p>
        ${listing.tags.length > 0 ? `
          <div class="listing-tags">
            ${listing.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
          </div>
        ` : ''}
        <div class="listing-meta">
          <span><i class="fas fa-user me-1"></i> ${listing.contactName}</span>
          <span><i class="fas fa-clock me-1"></i> ${timeAgo}</span>
        </div>
        <div class="mt-3">
          <button class="btn btn-sm btn-primary" onclick="showContactInfo('${listing.contactInfo}', '${listing.contactName}')">
            <i class="fas fa-envelope me-1"></i> Contact
          </button>
        </div>
      </div>
    </div>
  `;
}

function showContactInfo(contactInfo, contactName) {
  alert(`Contact ${contactName}:\n${contactInfo}`);
}

// ==================== Profile Page ====================
function loadUserProfile() {
  if (!currentUser) {
    window.location.href = 'login.html';
    return;
  }
  
  document.getElementById('profileName').textContent = currentUser.name;
  document.getElementById('profileEmail').textContent = currentUser.email;
  document.getElementById('profileBranch').textContent = `${currentUser.branch} - Year ${currentUser.year}`;
  
  const userListings = listings.filter(l => l.userId === currentUser.id);
  document.getElementById('userListingsCount').textContent = userListings.length;
  
  const joinDate = new Date(currentUser.createdAt);
  const monthsAgo = Math.floor((Date.now() - joinDate) / (1000 * 60 * 60 * 24 * 30));
  document.getElementById('memberSince').textContent = monthsAgo === 0 ? 'New' : `${monthsAgo}mo`;
  
  const container = document.getElementById('userListings');
  const noListings = document.getElementById('noListings');
  
  if (userListings.length === 0) {
    container.classList.add('d-none');
    noListings.classList.remove('d-none');
  } else {
    container.classList.remove('d-none');
    noListings.classList.add('d-none');
    container.innerHTML = userListings.map(listing => `
      <div class="user-listing-item">
        <button class="delete-listing-btn" onclick="deleteListing(${listing.id})">
          <i class="fas fa-trash"></i>
        </button>
        <span class="listing-category category-${listing.category}">${getCategoryName(listing.category)}</span>
        <h6 class="mt-2 mb-1">${listing.title}</h6>
        <p class="text-muted small mb-2">${truncateText(listing.description, 150)}</p>
        <small class="text-muted">
          <i class="fas fa-clock me-1"></i> ${getTimeAgo(new Date(listing.createdAt))}
        </small>
      </div>
    `).join('');
  }
}

// ==================== Helper Functions ====================
function getCategoryName(category) {
  const categories = {
    study: 'Study Partners',
    books: 'Books',
    projects: 'Projects',
    events: 'Events',
    other: 'Other'
  };
  return categories[category] || category;
}

function getCategoryIcon(category) {
  const icons = {
    study: '<i class="fas fa-user-friends"></i>',
    books: '<i class="fas fa-book"></i>',
    projects: '<i class="fas fa-laptop-code"></i>',
    events: '<i class="fas fa-calendar"></i>',
    other: '<i class="fas fa-ellipsis-h"></i>'
  };
  return icons[category] || '';
}

function truncateText(text, maxLength) {
  if (text.length <= maxLength) return text;
  return text.substr(0, maxLength) + '...';
}

function getTimeAgo(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  
  let interval = seconds / 31536000;
  if (interval > 1) return Math.floor(interval) + ' years ago';
  
  interval = seconds / 2592000;
  if (interval > 1) return Math.floor(interval) + ' months ago';
  
  interval = seconds / 86400;
  if (interval > 1) return Math.floor(interval) + ' days ago';
  
  interval = seconds / 3600;
  if (interval > 1) return Math.floor(interval) + ' hours ago';
  
  interval = seconds / 60;
  if (interval > 1) return Math.floor(interval) + ' minutes ago';
  
  return 'Just now';
}

function showAlert(message, type = 'info') {
  const alertDiv = document.createElement('div');
  alertDiv.className = `alert alert-${type} alert-dismissible fade show position-fixed top-0 start-50 translate-middle-x mt-3`;
  alertDiv.style.zIndex = '9999';
  alertDiv.innerHTML = `
    ${message}
    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
  `;
  document.body.appendChild(alertDiv);
  
  setTimeout(() => {
    alertDiv.remove();
  }, 3000);
}

function subscribeNewsletter() {
  const email = document.getElementById('newsletterEmail').value.trim();
  if (email) {
    showAlert('Thank you for subscribing!', 'success');
    document.getElementById('newsletterEmail').value = '';
  } else {
    showAlert('Please enter your email', 'warning');
  }
}

// ==================== Sample Data ====================
function createSampleData() {
  const sampleListings = [
    {
      id: Date.now() + 1,
      category: 'study',
      title: 'Looking for Data Structures Study Partner',
      description: 'Need someone to study with for the upcoming DS exam. Preferably someone good with trees and graphs. Can meet in library or online.',
      contactName: 'Rahul Sharma',
      contactInfo: 'rahul.sharma@ait.ac.in',
      tags: ['CSE', '3rd-year', 'evening'],
      userId: 0,
      userEmail: 'rahul.sharma@ait.ac.in',
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
    },
    {
      id: Date.now() + 2,
      category: 'books',
      title: 'Selling: Object Oriented Programming Textbook',
      description: 'Brand new OOP textbook by Balagurusamy. Used only for one semester. Selling for ₹300 (original price ₹600).',
      contactName: 'Priya Patel',
      contactInfo: '9876543210',
      tags: ['IT', 'textbook', 'cheap'],
      userId: 0,
      userEmail: 'priya.patel@ait.ac.in',
      createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString()
    },
    {
      id: Date.now() + 3,
      category: 'projects',
      title: 'Need Team Members for Web Development Project',
      description: 'Working on an e-commerce website for our final year project. Looking for 2 members who know React and Node.js.',
      contactName: 'Amit Kumar',
      contactInfo: 'amit.kumar@ait.ac.in',
      tags: ['Web Dev', '4th-year', 'urgent'],
      userId: 0,
      userEmail: 'amit.kumar@ait.ac.in',
      createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: Date.now() + 4,
      category: 'events',
      title: 'Hackathon This Weekend - Team Needed',
      description: 'There\'s a 24-hour hackathon this Saturday. Looking for 2-3 people interested in participating. Theme is AI/ML.',
      contactName: 'Sneha Reddy',
      contactInfo: 'sneha.reddy@ait.ac.in',
      tags: ['hackathon', 'AI', 'weekend'],
      userId: 0,
      userEmail: 'sneha.reddy@ait.ac.in',
      createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString()
    },
    {
      id: Date.now() + 5,
      category: 'study',
      title: 'Database Management Study Group',
      description: 'Starting a weekly DBMS study group. We meet every Tuesday at 5 PM in the library. All years welcome!',
      contactName: 'Vikram Singh',
      contactInfo: 'vikram.singh@ait.ac.in',
      tags: ['DBMS', 'study-group', 'weekly'],
      userId: 0,
      userEmail: 'vikram.singh@ait.ac.in',
      createdAt: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString()
    },
    {
      id: Date.now() + 6,
      category: 'other',
      title: 'Lost and Found: Black Calculator',
      description: 'Lost my black scientific calculator near the canteen yesterday. If found, please contact me. Reward offered.',
      contactName: 'Anjali Verma',
      contactInfo: '9123456789',
      tags: ['lost', 'calculator'],
      userId: 0,
      userEmail: 'anjali.verma@ait.ac.in',
      createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString()
    }
  ];
  
  listings = sampleListings;
  saveListings();
}

// ==================== Counter Animation ====================
function animateCounter() {
  const counters = document.querySelectorAll('.counter');
  counters.forEach(counter => {
    const target = parseInt(counter.getAttribute('data-target')) || parseInt(counter.innerText);
    const increment = target / 100;
    let current = 0;
    
    const updateCounter = () => {
      if (current < target) {
        current += increment;
        counter.innerText = Math.floor(current);
        setTimeout(updateCounter, 20);
      } else {
        counter.innerText = target;
      }
    };
    
    updateCounter();
  });
}

// Observe stats row for animation
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      animateCounter();
      observer.unobserve(entry.target);
    }
  });
});

const statsRow = document.querySelector('.stats-row');
if (statsRow) {
  observer.observe(statsRow);
}

// ==================== Navbar Scroll Effect ====================
window.addEventListener('scroll', function() {
  const nav = document.getElementById('mainNav');
  if (nav && window.scrollY > 50) {
    nav.style.background = 'rgba(15, 12, 41, 0.98)';
    nav.style.boxShadow = '0 5px 30px rgba(0, 0, 0, 0.3)';
  } else if (nav) {
    nav.style.background = 'rgba(15, 12, 41, 0.95)';
    nav.style.boxShadow = '0 2px 20px rgba(0, 0, 0, 0.1)';
  }
});

// ==================== Smooth Scrolling ====================
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      target.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }
  });
});