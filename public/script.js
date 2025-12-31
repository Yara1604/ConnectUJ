// Global State
let currentUser = null;
let currentPage = 'dashboard';
let ticketFilter = 'all';
let isLoginMode = true;
let globalFaqs = []; // We will fetch these from DB

// let faqs = [
//     { id: 1, category: 'Registration', question: 'How do I register for courses?', answer: 'You can register through the student portal during the registration period announced each semester. Make sure to check your registration date and time slot.' },
//     { id: 2, category: 'Technical', question: 'I forgot my password', answer: 'Click on "Forgot Password" on the login page and follow the instructions sent to your university email. If you still have issues, contact IT support.' },
//     { id: 3, category: 'Library', question: 'What are library opening hours?', answer: 'The library is open Sunday-Thursday 8AM-8PM, and Saturday 9AM-5PM. During exam periods, extended hours are available until 10PM.' },
//     { id: 4, category: 'Financial', question: 'How do I pay tuition fees?', answer: 'Tuition can be paid online through the financial portal or at the cashier office. We accept bank transfers, credit cards, and cash payments.' },
//     { id: 5, category: 'Academic', question: 'How do I drop a course?', answer: 'You can drop courses through the student portal during the add/drop period. After this period, you need to submit a petition form to the registrar office.' }
// ];

// ========================================
// Authentication Functions
// ========================================

// Toggle between Login and Signup
function toggleAuthMode() {
    isLoginMode = !isLoginMode;
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    const toggleBtn = document.getElementById('toggleAuthBtn');

    if (isLoginMode) {
        loginForm.classList.remove('hidden');
        signupForm.classList.add('hidden');
        toggleBtn.textContent = "Don't have an account? Sign Up";
    } else {
        loginForm.classList.add('hidden');
        signupForm.classList.remove('hidden');
        toggleBtn.textContent = "Already have an account? Login";
    }
}

// Handle Login
async function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (data.success) {
            currentUser = data.user;
            // Save to browser memory so refresh doesn't kill session
            localStorage.setItem('user', JSON.stringify(currentUser));
            showApp();
        } else {
            alert(data.message);
        }
    } catch (err) {
        console.error('Login error:', err);
        alert('Server connection failed');
    }
}

// Handle Signup
// REPLACE YOUR EXISTING handleSignup WITH THIS:
async function handleSignup(e) {
    e.preventDefault();
    
    // 1. Get Values
    const name = document.getElementById('signupName').value;
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;
    const confirmPassword = document.getElementById('signupConfirmPassword').value;

    // 2. Client-Side Validation
    if (!email.endsWith('@uj.edu.jo')) {
        alert('Please use your university email (@uj.edu.jo)');
        return;
    }

    if (password !== confirmPassword) {
        alert('Passwords do not match!');
        return;
    }

    if (password.length < 6) {
        alert('Password must be at least 6 characters long');
        return;
    }

    // --- DELETED: The 'users.find' check (The server handles this now) ---
    // --- DELETED: The 'users.length' check (MongoDB handles IDs now) ---

    // 3. Prepare Data
    const userData = {
        name: name,
        email: email,
        password: password,
        role: 'student' // Default role
    };

    try {
        // 4. Send to Server
        const response = await fetch('/api/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userData)
        });

        const data = await response.json();

        if (data.success) {
            alert('Account created! Please login.');
            toggleAuthMode();
            document.getElementById('signupForm').reset();
        } else {
            // The SERVER will tell us if the email exists
            alert(data.message); 
        }
    } catch (err) {
        console.error('Signup error:', err);
        alert('Could not connect to the server.');
    }
}

// Show Main App
async function showApp() {
    document.getElementById('authPage').classList.add('hidden');
    document.getElementById('appContainer').classList.remove('hidden');
    
    // Update user info
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('userRole').textContent = currentUser.role;
    document.getElementById('userAvatar').textContent = currentUser.name.charAt(0);
    
    // Build navigation menu
    buildNavMenu(); // Idk if this should stay

    const res = await fetch('/api/faqs');
    globalFaqs = await res.json();

    // Load dashboard
    navigateTo('dashboard');
}

// Logout
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        currentUser = null;
        document.getElementById('authPage').classList.remove('hidden');
        document.getElementById('appContainer').classList.add('hidden');
        
        // Clear forms
        document.getElementById('loginForm').reset();
        document.getElementById('signupForm').reset();
    }
}

// ========================================
// Navigation Functions
// ========================================

function buildNavMenu() {
    const navMenu = document.getElementById('navMenu');
    navMenu.innerHTML = '';

    const menuItems = [
        { id: 'dashboard', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6', label: 'Dashboard', roles: ['student', 'agent', 'admin'] },
        { id: 'chatbot', icon: 'M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z', label: 'AI Assistant', roles: ['student', 'agent', 'admin'] },
        { id: 'tickets', icon: 'M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z', label: 'Tickets', roles: ['student', 'agent', 'admin'] },
        { id: 'admin', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z', label: 'Admin Panel', roles: ['admin'] }
    ];

    menuItems.forEach(item => {
        if (item.roles.includes(currentUser.role)) {
            const li = document.createElement('li');
            li.className = 'nav-item';
            if (currentPage === item.id) li.classList.add('active');
            li.onclick = () => navigateTo(item.id);
            li.innerHTML = `
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${item.icon}"></path>
                </svg>
                <span>${item.label}</span>
            `;
            navMenu.appendChild(li);
        }
    });
}

function navigateTo(page) {
    currentPage = page;
    
    // Hide all pages
    document.querySelectorAll('.page-content').forEach(p => p.classList.add('hidden'));
    
    // Show selected page
    document.getElementById(page + 'Page').classList.remove('hidden');
    
    // Update active nav item
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    event.currentTarget?.classList.add('active');
    
    // Update page title
    const titles = {
        dashboard: 'Dashboard',
        chatbot: 'AI Assistant',
        tickets: 'Support Tickets',
        admin: 'Admin Panel'
    };
    document.getElementById('pageTitle').textContent = titles[page];
    
    // Load page content
    switch(page) {
        case 'dashboard':
            loadDashboard();
            break;
        case 'chatbot':
            loadChatbot();
            break;
        case 'tickets':
            loadTickets();
            break;
        case 'admin':
            loadAdmin();
            break;
    }
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('collapsed');
}

// ========================================
// Dashboard Functions
// ========================================

async function loadDashboard() {
    try {
        // 1. Fetch Stats (Total, Open, etc.) from the server
        const statsRes = await fetch(`/api/stats?userId=${currentUser._id}&role=${currentUser.role}`);
        const stats = await statsRes.json();

        // 2. Fetch Recent Tickets (Using the same API as the tickets page)
        const ticketsRes = await fetch(`/api/tickets?userId=${currentUser._id}&role=${currentUser.role}`);
        const allTickets = await ticketsRes.json();
        
        // Take only the first 5 for the "Recent" list
        const recentTicketsList = allTickets.slice(0, 5); 

        // 3. Render Stats Cards (This part is mostly the same as before, just using real data)
        const statsGrid = document.getElementById('statsGrid');
        statsGrid.innerHTML = `
            ${createStatCard('Total Tickets', stats.total, 'blue', 'M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z')}
            ${createStatCard('Open', stats.open, 'yellow', 'M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z')}
            ${createStatCard('In Progress', stats.inProgress, 'orange', 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z')}
            ${createStatCard('Resolved', stats.resolved, 'green', 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z')}
        `;

        // 4. Render Recent Tickets List
        const recentTicketsContainer = document.getElementById('recentTickets');
        
        if (recentTicketsList.length === 0) {
            recentTicketsContainer.innerHTML = '<p style="text-align: center; color: #6b7280; padding: 40px;">No tickets yet. Create your first ticket to get started!</p>';
        } else {
            // We reuse the createTicketCard function you already updated
            recentTicketsContainer.innerHTML = recentTicketsList.map(ticket => createTicketCard(ticket)).join('');
        }

    } catch (err) {
        console.error("Error loading dashboard data:", err);
        // Optional: Show error on screen
        document.getElementById('statsGrid').innerHTML = '<p>Error loading statistics. Is the server running?</p>';
    }
}

function createStatCard(title, value, color, iconPath) {
    return `
        <div class="stat-card">
            <div class="stat-info">
                <h3>${title}</h3>
                <p>${value}</p>
            </div>
            <div class="stat-icon ${color}">
                <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${iconPath}"></path>
                </svg>
            </div>
        </div>
    `;
}

// ========================================
// Chatbot Functions
// ========================================

function loadChatbot() {
    const chatMessages = document.getElementById('chatMessages');
    chatMessages.innerHTML = '<div class="message bot">Hello! I\'m your UJ Campus Assistant. How can I help you today?</div>';
}

async function sendMessage() {
    const input = document.getElementById('chatInput');
    const message = input.value.trim();
    
    if (!message) return;

    const chatMessages = document.getElementById('chatMessages');
    
    // 1. Add User Message
    const userMsg = document.createElement('div');
    userMsg.className = 'message user';
    userMsg.textContent = message;
    chatMessages.appendChild(userMsg);
    
    // Clear input & scroll down
    input.value = '';
    chatMessages.scrollTop = chatMessages.scrollHeight;

    // 2. Show "Typing..." indicator (Optional but looks cool)
    const typingMsg = document.createElement('div');
    typingMsg.className = 'message bot typing';
    typingMsg.textContent = 'Typing...';
    chatMessages.appendChild(typingMsg);

    try {
        // 3. Send to your new AI route
        const res = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message })
        });

        const data = await res.json();
        
        // 4. Remove typing indicator
        chatMessages.removeChild(typingMsg);

        // 5. Add AI Response
        const botMsg = document.createElement('div');
        botMsg.className = 'message bot';
        
        // Clean up formatting (Gemini sometimes uses **bold**)
        botMsg.textContent = data.reply.replace(/\*\*/g, ''); 
        
        chatMessages.appendChild(botMsg);
        chatMessages.scrollTop = chatMessages.scrollHeight;

    } catch (err) {
        chatMessages.removeChild(typingMsg);
        const errorMsg = document.createElement('div');
        errorMsg.className = 'message bot';
        errorMsg.textContent = "Sorry, I couldn't reach the server.";
        chatMessages.appendChild(errorMsg);
    }
}

// script.js

function getBotResponse(query) {
    const lowerQuery = query.toLowerCase();
    
    // 1. Search for exact matches in the Database FAQs
    const matchedFaq = globalFaqs.find(faq => 
        faq.question.toLowerCase().includes(lowerQuery) ||
        lowerQuery.includes(faq.question.toLowerCase().split(' ').slice(0, 3).join(' ').toLowerCase())
    );
    
    if (matchedFaq) {
        return matchedFaq.answer;
    }
    
    // 2. Keyword Matching (FIXED: Changed 'faqs' to 'globalFaqs')
    // The previous code failed here because 'faqs' array was deleted
    if (lowerQuery.includes('register') || lowerQuery.includes('registration')) {
        return globalFaqs.find(f => f.category === 'Registration')?.answer || 'Please check the student portal for registration information.';
    } else if (lowerQuery.includes('password') || lowerQuery.includes('login') || lowerQuery.includes('forgot')) {
        return globalFaqs.find(f => f.question.toLowerCase().includes('password'))?.answer || 'You can reset your password using the "Forgot Password" link on the login page.';
    } else if (lowerQuery.includes('library') || lowerQuery.includes('hours') || lowerQuery.includes('open')) {
        return globalFaqs.find(f => f.category === 'Library')?.answer || 'The library is open Sunday-Thursday 8AM-8PM, and Saturday 9AM-5PM.';
    } else if (lowerQuery.includes('fee') || lowerQuery.includes('tuition') || lowerQuery.includes('pay') || lowerQuery.includes('payment')) {
        return globalFaqs.find(f => f.category === 'Financial')?.answer || 'Tuition can be paid online through the financial portal or at the cashier office.';
    } else if (lowerQuery.includes('drop') || lowerQuery.includes('course')) {
        return 'You can drop courses through the student portal during the add/drop period.';
    }
    
    return 'I couldn\'t find an exact answer. Would you like to create a support ticket for personalized assistance?';
}

// ========================================
// Tickets Functions
// ========================================

async function loadTickets() {
    // 1. UI Logic: Show/hide 'Create Ticket' button
    const createBtn = document.getElementById('createTicketBtn');
    if (currentUser.role === 'student') {
        createBtn.classList.remove('hidden');
    } else {
        createBtn.classList.add('hidden');
    }

    // 2. Render Filter Buttons
    const filtersContainer = document.getElementById('ticketFilters');
    const filters = ['all', 'Open', 'In Progress', 'Resolved'];
    filtersContainer.innerHTML = filters.map(filter => `
        <button class="filter-btn ${ticketFilter === filter ? 'active' : ''}" onclick="filterTickets('${filter}')">
            ${filter.charAt(0).toUpperCase() + filter.slice(1)}
        </button>
    `).join('');

    // 3. FETCH DATA FROM SERVER (The Big Change)
    try {
        // We pass the userId and role so the server knows what to send us
        const res = await fetch(`/api/tickets?userId=${currentUser._id}&role=${currentUser.role}`);
        tickets = await res.json(); // Update the global variable with real data
        
        // 4. Render the data we just got
        renderTickets();
    } catch (err) {
        console.error('Error loading tickets:', err);
        document.getElementById('ticketsList').innerHTML = '<p class="error-text">Failed to load tickets.</p>';
    }
}

function filterTickets(filter) {
    ticketFilter = filter;
    
    // Update active filter button
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.textContent.trim().toLowerCase() === filter.toLowerCase()) {
            btn.classList.add('active');
        }
    });
    
    renderTickets();
}

function renderTickets() {
    const ticketsList = document.getElementById('ticketsList');
    
    // 1. Filter by Status (Open, Resolved, etc.)
    // We use the 'tickets' global variable which we just filled in loadTickets()
    let visibleTickets = tickets;
    
    if (ticketFilter !== 'all') {
        visibleTickets = tickets.filter(t => t.status === ticketFilter);
    }
    
    // 2. Render to HTML
    if (visibleTickets.length === 0) {
        ticketsList.innerHTML = '<p style="text-align: center; color: #6b7280; padding: 40px;">No tickets found.</p>';
    } else {
        // We map each ticket to an HTML card
        ticketsList.innerHTML = visibleTickets.map(ticket => createTicketCard(ticket)).join('');
    }
}

function createTicketCard(ticket) {
    const statusClass = ticket.status.toLowerCase().replace(' ', '-');
    
    // We format the date nicely since MongoDB stores it as a long ISO string
    const date = new Date(ticket.createdAt).toLocaleDateString();

    // NOTICE: We use ticket._id inside the onclick
    return `
        <div class="ticket-card" onclick='viewTicket(${JSON.stringify(ticket).replace(/'/g, "&apos;")})'>
            <div class="ticket-header-row">
                <div class="ticket-title">${ticket.title}</div>
                <span class="status-badge status-${statusClass}">${ticket.status}</span>
            </div>
            <p class="ticket-description">${ticket.description.substring(0, 100)}${ticket.description.length > 100 ? '...' : ''}</p>
            <div class="ticket-meta">
                <span>📁 ${ticket.category}</span>
                <span>⚠️ ${ticket.priority}</span>
                <span>📅 ${date}</span>
            </div>
        </div>
    `;
}

function showCreateTicket() {
    document.getElementById('createTicketModal').classList.add('active');
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}


// script.js

async function viewTicket(oldTicketData) {
    // 1. Open Modal immediately (loading state)
    const modal = document.getElementById('viewTicketModal');
    modal.classList.add('active');
    
    // Show loading text while we fetch fresh data
    document.getElementById('ticketResponses').innerHTML = '<p>Loading latest replies...</p>';

    try {
        // 2. FETCH FRESH DATA from Server
        // We use the ID from the clicked ticket to get the newest version
        const res = await fetch(`/api/tickets/${oldTicketData._id}`);
        const ticket = await res.json();

        // 3. Populate Info
        document.getElementById('viewTicketId').value = ticket._id;
        document.getElementById('viewTicketTitle').textContent = ticket.title;
        document.getElementById('viewTicketDesc').textContent = ticket.description;
        document.getElementById('viewTicketCategory').textContent = ticket.category;
        document.getElementById('viewTicketPriority').textContent = ticket.priority;

        // 4. Populate Responses (Now guaranteed to be fresh)
        const responseContainer = document.getElementById('ticketResponses');
        if (ticket.responses && ticket.responses.length > 0) {
            responseContainer.innerHTML = ticket.responses.map(r => `
                <div style="background: #eff6ff; padding: 12px; border-radius: 8px; margin-bottom: 10px; border: 1px solid #dbeafe;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                        <strong style="color: #1e40af; font-size: 13px;">${r.agent}</strong>
                        <span style="color: #6b7280; font-size: 11px;">${new Date(r.time).toLocaleString()}</span>
                    </div>
                    <p style="color: #374151; font-size: 14px; line-height: 1.4;">${r.message}</p>
                </div>
            `).join('');
        } else {
            responseContainer.innerHTML = '<p style="color: #9ca3af; font-style: italic; padding: 10px; text-align: center;">No replies yet.</p>';
        }

        // 5. PERMISSIONS: Hide Reply Form for Students
        const updateForm = document.getElementById('updateTicketForm');
        
        if (currentUser.role === 'student') {
            // HIDE the entire form so they can't reply or change status
            updateForm.style.display = 'none'; 
        } else {
            // SHOW form for Admins
            updateForm.style.display = 'block';
            
            // Reset form controls
            document.getElementById('updateTicketStatus').value = ticket.status;
            document.getElementById('updateTicketResponse').value = '';
            
            // Ensure status dropdown is visible/enabled for admin
            document.getElementById('updateTicketStatus').closest('.form-group').classList.remove('hidden');
            document.querySelector('#updateTicketForm button').textContent = "Update Ticket";
        }

    } catch (err) {
        console.error(err);
        document.getElementById('ticketResponses').innerHTML = '<p style="color: red">Failed to load details.</p>';
    }
}


async function handleUpdateTicket(e) {
    e.preventDefault();

    const ticketId = document.getElementById('viewTicketId').value;
    const status = document.getElementById('updateTicketStatus').value;
    const response = document.getElementById('updateTicketResponse').value;

    const updateData = {
        status: status,
        agentName: currentUser.name // Send the name of the person replying
    };

    // Only add response if they typed one
    if (response.trim()) {
        updateData.response = response;
    }

    try {
        const res = await fetch(`/api/tickets/${ticketId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updateData)
        });

        if (res.ok) {
            alert('Ticket updated successfully!');
            closeModal('viewTicketModal');
            document.getElementById('updateTicketForm').reset();
            loadTickets(); // Refresh list to see changes
        } else {
            alert('Failed to update ticket');
        }
    } catch (err) {
        console.error(err);
        alert('Error connecting to server');
    }
}


async function handleCreateTicket(e) {
    e.preventDefault();
    
    const newTicket = {
        userId: currentUser._id, // Notice the underscore!
        title: document.getElementById('ticketTitle').value,
        category: document.getElementById('ticketCategory').value,
        priority: document.getElementById('ticketPriority').value,
        description: document.getElementById('ticketDescription').value,
        status: 'Open'
    };
    
    await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTicket)
    });
    
    alert('Ticket created successfully!');
    closeModal('createTicketModal');
    document.getElementById('createTicketForm').reset();
    loadTickets();
}
// ========================================
// Admin Functions
// ========================================

function loadAdmin() {
    // Security Check
    if (currentUser.role !== 'admin') {
        alert('Access denied. Admin privileges required.');
        navigateTo('dashboard');
        return;
    }
    
    // Load the default tab
    switchTab('faqs');
}

function switchTab(tabName) {
    // 1. Update visual buttons
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    // Find the button that calls this function with this tabName
    const activeBtn = Array.from(document.querySelectorAll('.tab-btn')).find(b => b.textContent.toLowerCase().includes(tabName));
    if (activeBtn) activeBtn.classList.add('active');
    
    // 2. Hide all content
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    
    // 3. Show selected content & Load Data
    const activeContent = document.getElementById(tabName + 'Tab');
    activeContent.classList.add('active');

    if (tabName === 'faqs') loadFaqsTab();
    if (tabName === 'analytics') loadAnalyticsTab();
    if (tabName === 'users') loadUsersTab();
}

async function loadFaqsTab() {
    const faqsTab = document.getElementById('faqsTab');
    
    // Fetch latest FAQs to ensure list is up to date
    try {
        const res = await fetch('/api/faqs');
        globalFaqs = await res.json(); // Update global variable too
    } catch(err) {
        console.error(err);
    }

    faqsTab.innerHTML = `
        <div class="faq-form">
            <h4>Add New FAQ</h4>
            <div style="display: grid; gap: 12px;">
                <select class="form-control" id="newFaqCategory">
                    <option>Technical</option>
                    <option>Academic</option>
                    <option>Financial</option>
                    <option>Library</option>
                    <option>Registration</option>
                </select>
                <input type="text" class="form-control" id="newFaqQuestion" placeholder="Question">
                <textarea class="form-control" id="newFaqAnswer" placeholder="Answer" rows="3"></textarea>
                <button class="btn btn-blue" onclick="addFAQ()">Add FAQ</button>
            </div>
        </div>
        <div id="faqList">
            ${globalFaqs.map(faq => `
                <div class="faq-item">
                    <span class="faq-category">${faq.category}</span>
                    <div class="faq-question">${faq.question}</div>
                    <div class="faq-answer">${faq.answer}</div>
                </div>
            `).join('')}
        </div>
    `;
}

// Ensure addFAQ is updated to post to server (as discussed before)
async function addFAQ() {
    const category = document.getElementById('newFaqCategory').value;
    const question = document.getElementById('newFaqQuestion').value;
    const answer = document.getElementById('newFaqAnswer').value;
    
    if (!question || !answer) {
        alert('Please fill in both question and answer');
        return;
    }
    
    try {
        await fetch('/api/faqs', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ category, question, answer })
        });
        alert('FAQ added successfully!');
        loadFaqsTab(); // Refresh list
    } catch (err) {
        alert('Failed to add FAQ');
    }
}

async function loadAnalyticsTab() {
    const analyticsTab = document.getElementById('analyticsTab');
    analyticsTab.innerHTML = '<p>Loading stats...</p>';

    try {
        // Fetch stats from the server instead of counting local arrays
        const res = await fetch(`/api/stats?role=admin`);
        const stats = await res.json();

        analyticsTab.innerHTML = `
            <div class="analytics-grid">
                <div class="analytics-card" style="background: #eff6ff;">
                    <h4>Total Tickets</h4>
                    <p style="color: #2563eb;">${stats.total}</p>
                </div>
                <div class="analytics-card" style="background: #d1fae5;">
                    <h4>Resolved</h4>
                    <p style="color: #10b981;">${stats.resolved}</p>
                </div>
                <div class="analytics-card" style="background: #fed7aa;">
                    <h4>Open / In Progress</h4>
                    <p style="color: #ea580c;">${stats.open + stats.inProgress}</p>
                </div>
            </div>
            
            <div style="border: 1px solid #e5e7eb; border-radius: 10px; padding: 20px; margin-top: 20px;">
                <h4 style="margin-bottom: 15px;">System Health</h4>
                <p style="color: #6b7280;">• Database Status: <span style="color:green">Connected</span></p>
                <p style="color: #6b7280;">• Total FAQs: ${globalFaqs.length}</p>
                <p style="color: #6b7280;">• AI Model: Gemini 1.5 Flash</p>
            </div>
        `;
    } catch (err) {
        analyticsTab.innerHTML = '<p style="color:red">Error loading analytics.</p>';
    }
}

async function loadUsersTab() {
    const usersTab = document.getElementById('usersTab');
    usersTab.innerHTML = '<p>Loading users...</p>';

    try {
        const res = await fetch('/api/users');
        const usersList = await res.json();

        usersTab.innerHTML = usersList.map(user => `
            <div class="user-item">
                <div class="user-item-info">
                    <h4>${user.name}</h4>
                    <p>${user.email}</p>
                </div>
                <span class="role-badge" style="background:${user.role === 'admin' ? '#fee2e2' : '#dbeafe'}; color:${user.role === 'admin' ? '#b91c1c' : '#1e40af'}">
                    ${user.role}
                </span>
            </div>
        `).join('');
    } catch (err) {
        usersTab.innerHTML = '<p style="color:red">Error loading users. (Make sure /api/users route exists in server.js)</p>';
    }
}

// ========================================
// Event Listeners
// ========================================

document.addEventListener('DOMContentLoaded', function() {
    // Auth form listeners
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('signupForm').addEventListener('submit', handleSignup);
    document.getElementById('toggleAuthBtn').addEventListener('click', toggleAuthMode);
    
    // Ticket form listener
    document.getElementById('createTicketForm').addEventListener('submit', handleCreateTicket);
    
    // Close modal on background click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.classList.remove('active');
            }
        });
    });
});

// Check for saved session
document.addEventListener('DOMContentLoaded', () => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        showApp();
    }
});

document.getElementById('updateTicketForm').addEventListener('submit', handleUpdateTicket);