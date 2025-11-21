
        // Global variables
        let currentUser = null;
        let tenants = JSON.parse(localStorage.getItem('tenants')) || [];
        let deletedTenants = JSON.parse(localStorage.getItem('deletedTenants')) || [];
        let currentTenantId = null;

        // Theme management
        const themeToggle = document.getElementById('themeToggle');
        const body = document.body;
        let isDark = localStorage.getItem('theme') === 'dark';

        function toggleTheme() {
            isDark = !isDark;
            if (isDark) {
                body.classList.add('dark');
                themeToggle.textContent = '☀️ Light Mode';
                localStorage.setItem('theme', 'dark');
            } else {
                body.classList.remove('dark');
                themeToggle.textContent = '🌙 Dark Mode';
                localStorage.setItem('theme', 'light');
            }
        }

        themeToggle.addEventListener('click', toggleTheme);

        // Initialize theme
        if (isDark) {
            body.classList.add('dark');
            themeToggle.textContent = '☀️ Light Mode';
        }

        // Generate unique tenant ID
        function generateTenantId() {
            const now = new Date();
            const year = now.getFullYear();
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const day = String(now.getDate()).padStart(2, '0');
            
            // Find the next sequential number for today
            const datePrefix = `${year}${month}${day}`;
            const existingIds = tenants
                .map(t => t.id)
                .filter(id => id.startsWith(datePrefix))
                .map(id => parseInt(id.slice(-3)))
                .sort((a, b) => b - a);
            
            const nextNumber = existingIds.length > 0 ? existingIds[0] + 1 : 1;
            return `${datePrefix}${String(nextNumber).padStart(3, '0')}`;
        }

        // User type toggle
        document.getElementById('userType').addEventListener('change', function() {
            const adminLogin = document.getElementById('adminLogin');
            const tenantLogin = document.getElementById('tenantLogin');
            
            if (this.value === 'admin') {
                adminLogin.classList.remove('hidden');
                tenantLogin.classList.add('hidden');
            } else {
                adminLogin.classList.add('hidden');
                tenantLogin.classList.remove('hidden');
            }
        });

        // Login function
        function login() {
            const userType = document.getElementById('userType').value;
            
            if (userType === 'admin') {
                const username = document.getElementById('adminUsername').value;
                const password = document.getElementById('adminPassword').value;
                
                if (username === 'admin' && password === 'admin123') {
                    currentUser = { type: 'admin', username: 'admin' };
                    showDashboard('admin');
                } else {
                    customAlert('Invalid admin credentials!', 'Login Error');
                }
            } else {
                const tenantId = document.getElementById('tenantId').value;
                const tenant = tenants.find(t => t.id === tenantId);
                
                if (tenant) {
                    currentUser = { type: 'tenant', data: tenant };
                    showDashboard('tenant');
                } else {
                    customAlert('Invalid tenant ID!', 'Login Error');
                }
            }
        }

        // Show dashboard
        function showDashboard(type) {
            document.getElementById('loginScreen').classList.add('hidden');
            
            if (type === 'admin') {
                document.getElementById('adminDashboard').classList.remove('hidden');
                loadAdminData();
            } else {
                document.getElementById('tenantDashboard').classList.remove('hidden');
                loadTenantData();
            }
        }

        // Custom alert function
        function customAlert(message, title) {
            const alertContainer = document.getElementById('alertContainer');
            const alertTitle = document.getElementById('alertTitle');
            const alertMessage = document.getElementById('alertMessage');
            const alertClose = document.getElementById('alertClose');

            alertTitle.textContent = title;
            alertMessage.textContent = message;
