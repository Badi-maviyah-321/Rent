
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

        // Logout function
        function logout() {
            currentUser = null;
            document.getElementById('adminDashboard').classList.add('hidden');
            document.getElementById('tenantDashboard').classList.add('hidden');
            document.getElementById('loginScreen').classList.remove('hidden');
            
            // Clear form fields
            document.getElementById('adminUsername').value = '';
            document.getElementById('adminPassword').value = '';
            document.getElementById('tenantId').value = '';
        }

        // Admin section navigation
        function showAdminSection(section) {
            // Hide all sections
            document.querySelectorAll('.admin-section').forEach(s => s.classList.add('hidden'));
            
            // Show selected section
            document.getElementById(`admin${section.charAt(0).toUpperCase() + section.slice(1)}`).classList.remove('hidden');
            
            // Update navigation
            document.querySelectorAll('.admin-nav-btn').forEach(btn => {
                btn.classList.remove('border-whatsapp-primary', 'text-whatsapp-primary');
                btn.classList.add('border-transparent', 'text-gray-500');
                btn.classList.add('dark:text-gray-300');
            });
            
            event.target.classList.remove('border-transparent', 'text-gray-500', 'dark:text-gray-300');
            event.target.classList.add('border-whatsapp-primary', 'text-whatsapp-primary');
            
            // Load section-specific data
            if (section === 'reports') {
                updateReportsData();
            } else if (section === 'reminders') {
                loadReminders();
            } else if (section === 'deleted') {
                loadDeletedTenants();
            }
        }

        // Load admin data
        function loadAdminData() {
            loadTenants();
            updateReportsData();
        }

        // Load tenants table
        function loadTenants() {
            const tbody = document.getElementById('tenantsTable');
            tbody.innerHTML = '';
            
            tenants.forEach(tenant => {
                const row = document.createElement('tr');
                row.className = 'hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors';
                const dueAmount = calculateDueAmount(tenant);
                const isOverdue = tenant.reminderCount >= 3;
                
                let statusBadge, statusText;
                if (dueAmount > 0) {
                    if (isOverdue) {
                        statusBadge = 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
                        statusText = '🚨 OVERDUE';
                    } else {
                        statusBadge = 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400';
                        statusText = '⚠️ PENDING';
                    }
                } else {
                    statusBadge = 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
                    statusText = '✅ PAID';
                }
                
                const otherBillsCount = tenant.otherBills ? tenant.otherBills.filter(b => !b.paid).length : 0;
                const otherBillsAmount = tenant.otherBills ? tenant.otherBills.filter(b => !b.paid).reduce((sum, b) => sum + b.amount, 0) : 0;
                
                // Check if current month rent is paid
                const now = new Date();
                const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
                const currentMonthPayment = tenant.payments?.find(p => 
                    p.date.startsWith(currentMonth) && p.type === 'rent'
                );
                const isCurrentMonthPaid = !!currentMonthPayment;
                
                row.innerHTML = `
                    <td class="px-6 py-4 whitespace-nowrap">
                        <div class="flex items-center">
                            <div class="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mr-3 cursor-pointer" onclick="showTenantProfile('${tenant.id}')">
                                <span class="text-blue-600 dark:text-blue-400 text-xs">👤</span>
                            </div>
                            <div>
                                <div class="text-sm font-medium text-gray-900 dark:text-white cursor-pointer" onclick="showTenantProfile('${tenant.id}')">${tenant.id}</div>
                                <div class="text-xs text-gray-500 dark:text-gray-400">Since ${tenant.joinDate}</div>
                            </div>
                        </div>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                        <div class="text-sm font-medium text-gray-900 dark:text-white">${tenant.name}</div>
                        <div class="text-xs text-gray-500 dark:text-gray-400">${tenant.phone}</div>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                        <div class="text-sm font-medium text-gray-900 dark:text-white">${tenant.room}</div>
                        <div class="text-xs text-gray-500 dark:text-gray-400">₹${tenant.rent}/month</div>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                        <span class="status-badge ${statusBadge}">${statusText}</span>
                        ${tenant.reminderCount ? `<div class="text-xs text-gray-500 dark:text-gray-400 mt-1">Reminders: ${tenant.reminderCount}/3</div>` : ''}
                        ${isCurrentMonthPaid ? `<div class="text-xs text-green-600 dark:text-green-400 mt-1">Paid on: ${currentMonthPayment.date}</div>` : ''}
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                        <div class="text-sm font-bold ${dueAmount > 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}">
                            ${dueAmount > 0 ? `₹${dueAmount}` : '₹0'}
                        </div>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                        <div class="text-sm">
                            ${otherBillsCount > 0 ? 
                                `<div class="text-orange-600 dark:text-orange-400 font-medium">${otherBillsCount} Bills</div>
                                 <div class="text-xs text-orange-500 dark:text-orange-300">₹${otherBillsAmount}</div>` : 
                                `<div class="text-gray-500 dark:text-gray-400">No Bills</div>`
                            }
                        </div>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div class="flex space-x-2">
                            <button onclick="updatePayment('${tenant.id}')" class="bg-green-100 hover:bg-green-200 dark:bg-green-900/20 dark:hover:bg-green-900/40 text-green-700 dark:text-green-400 px-3 py-1 rounded-full text-xs transition-colors">
                                💰 Payment
                            </button>
                            ${isCurrentMonthPaid ? 
                                `<button onclick="markAsUnpaid('${tenant.id}')" class="bg-orange-100 hover:bg-orange-200 dark:bg-orange-900/20 dark:hover:bg-orange-900/40 text-orange-700 dark:text-orange-400 px-3 py-1 rounded-full text-xs transition-colors">
                                    🔁 Unpaid
                                </button>` : ''}
                            <button onclick="editTenant('${tenant.id}')" class="bg-blue-100 hover:bg-blue-200 dark:bg-blue-900/20 dark:hover:bg-blue-900/40 text-blue-700 dark:text-blue-400 px-3 py-1 rounded-full text-xs transition-colors">
                                ✏️ Edit
                            </button>
                            <button onclick="deleteTenant('${tenant.id}')" class="bg-red-100 hover:bg-red-200 dark:bg-red-900/20 dark:hover:bg-red-900/40 text-red-700 dark:text-red-400 px-3 py-1 rounded-full text-xs transition-colors">
                                🗑️ Delete
                            </button>
                        </div>
                    </td>
                `;
                tbody.appendChild(row);
            });
        }

        // Calculate due amount
        function calculateDueAmount(tenant) {
            const now = new Date();
            const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
            const joinDate = new Date(tenant.joinDate);
            
            let totalDue = 0;
            
            // Calculate months since joining
            const monthsSinceJoin = (now.getFullYear() - joinDate.getFullYear()) * 12 + 
                                   (now.getMonth() - joinDate.getMonth());
            
            // Only calculate rent if tenant has been here for more than current month
            // OR if they joined this month but it's after the 5th
            const shouldCalculateRent = monthsSinceJoin > 0 || 
                                       (monthsSinceJoin === 0 && now.getDate() > 5);
            
            if (!shouldCalculateRent) {
                // New tenant - no rent due yet
                return 0;
            }
            
            // Check current month rent (only if rent should be calculated)
            if (shouldCalculateRent) {
                const currentMonthPayment = tenant.payments?.find(p => 
                    p.date.startsWith(currentMonth) && p.type === 'rent'
                );
                
                if (!currentMonthPayment) {
                    totalDue += tenant.rent;
                }
            }
            
            // Check all previous months since joining (excluding join month if joined this month)
            if (monthsSinceJoin > 0) {
                for (let i = 1; i <= monthsSinceJoin; i++) {
                    const checkDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
                    const checkMonth = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}`;
                    
                    // Only check months after join date
                    if (checkDate >= new Date(joinDate.getFullYear(), joinDate.getMonth(), 1)) {
                        const monthPayment = tenant.payments?.find(p => 
                            p.date.startsWith(checkMonth) && p.type === 'rent'
                        );
                        
                        if (!monthPayment) {
                            totalDue += tenant.rent;
                        }
                    }
                }
            }
            
            // Add other pending bills
            if (tenant.otherBills) {
                tenant.otherBills.forEach(bill => {
                    if (!bill.paid) {
                        totalDue += bill.amount;
                    }
                });
            }
            
            return totalDue;
        }

        // Show add tenant modal
        function showAddTenantModal() {
            document.getElementById('addTenantModal').classList.remove('hidden');
        }

        // Close add tenant modal
        function closeAddTenantModal() {
            document.getElementById('addTenantModal').classList.add('hidden');
            document.getElementById('addTenantForm').reset();
        }

        // Add tenant form submission
        document.getElementById('addTenantForm').addEventListener('submit', function(e) {
            e.preventDefault();
            
            const tenant = {
                id: generateTenantId(),
                name: document.getElementById('tenantName').value,
                room: document.getElementById('roomNumber').value,
                rent: parseInt(document.getElementById('monthlyRent').value),
                phone: document.getElementById('phoneNumber').value,
                joinDate: new Date().toISOString().split('T')[0],
                payments: [],
                otherBills: []
            };
            
            tenants.push(tenant);
            localStorage.setItem('tenants', JSON.stringify(tenants));
            
            alert(`Tenant added successfully!\nTenant ID: ${tenant.id}\nPlease share this ID with the tenant for login.`);
            
            closeAddTenantModal();
            loadTenants();
        });

        // Update payment
        function updatePayment(tenantId) {
            currentTenantId = tenantId;
            const tenant = tenants.find(t => t.id === tenantId);
            
            // Pre-fill with rent amount
            document.getElementById('paymentAmount').value = tenant.rent;
            
            // Reset to payment tab
            showPaymentTab('payment');
            
            document.getElementById('paymentModal').classList.remove('hidden');
        }

        // Close payment modal
        function closePaymentModal() {
            document.getElementById('paymentModal').classList.add('hidden');
            currentTenantId = null;
        }

        // Process payment
        function processPayment() {
            const tenant = tenants.find(t => t.id === currentTenantId);
            const paymentType = document.getElementById('paymentType').value;
            const amount = parseInt(document.getElementById('paymentAmount').value);
            const method = document.getElementById('paymentMethod').value;
            const notes = document.getElementById('paymentNotes').value;
            
            const payment = {
                id: Date.now(),
                type: paymentType,
                amount: amount,
                method: method,
                notes: notes,
                date: new Date().toISOString().split('T')[0],
                timestamp: new Date().toISOString()
            };
            
            if (!tenant.payments) {
                tenant.payments = [];
            }
            
            tenant.payments.push(payment);
            
            // Log admin activity
            logAdminActivity(tenant.id, `Payment of ₹${amount} recorded for ${paymentType}`, 'payment');
            
            // If it's an other bill, mark it as paid
            if (paymentType !== 'rent' && tenant.otherBills) {
                const bill = tenant.otherBills.find(b => b.type === paymentType && !b.paid);
                if (bill) {
                    bill.paid = true;
                    bill.paidDate = new Date().toISOString().split('T')[0];
                    logAdminActivity(tenant.id, `Bill '${bill.description}' marked as paid`, 'bill');
                }
            }
            
            // Make sure to update the tenant in the tenants array
            const tenantIndex = tenants.findIndex(t => t.id === currentTenantId);
            if (tenantIndex !== -1) {
                tenants[tenantIndex] = tenant;
            }
            
            localStorage.setItem('tenants', JSON.stringify(tenants));
            
            alert('Payment updated successfully!');
            closePaymentModal();
            loadTenants(); // This will refresh the tenant table with updated status
        }

        // Edit tenant
        function editTenant(tenantId) {
            const tenant = tenants.find(t => t.id === tenantId);
            currentTenantId = tenantId;
            
            // Populate form with current data
            document.getElementById('editTenantName').value = tenant.name;
            document.getElementById('editRoomNumber').value = tenant.room;
            document.getElementById('editMonthlyRent').value = tenant.rent;
            document.getElementById('editPhoneNumber').value = tenant.phone;
            
            document.getElementById('editTenantModal').classList.remove('hidden');
        }

        // Close edit tenant modal
        function closeEditTenantModal() {
            document.getElementById('editTenantModal').classList.add('hidden');
            currentTenantId = null;
        }

        // Custom Alert Function
        function customAlert(message, title = 'Information') {
            document.getElementById('customAlertTitle').textContent = title;
            document.getElementById('customAlertMessage').textContent = message;
            document.getElementById('customAlertModal').classList.remove('hidden');
        }

        // Close custom alert
        function closeCustomAlert() {
            document.getElementById('customAlertModal').classList.add('hidden');
        }

        // Custom Confirm Function
        function customConfirm(message, title = 'Confirm', callback) {
            document.getElementById('customConfirmTitle').textContent = title;
            document.getElementById('customConfirmMessage').textContent = message;
            window.customConfirmCallback = callback;
            document.getElementById('customConfirmModal').classList.remove('hidden');
        }

        // Confirm custom confirm
        function confirmCustomConfirm() {
            document.getElementById('customConfirmModal').classList.add('hidden');
            if (window.customConfirmCallback) {
                window.customConfirmCallback();
            }
        }

        // Close custom confirm
        function closeCustomConfirm() {
            document.getElementById('customConfirmModal').classList.add('hidden');
        }

        // Show Tenant Profile
        function showTenantProfile(tenantId) {
            const tenant = tenants.find(t => t.id === tenantId);
            if (!tenant) return;
            
            const dueAmount = calculateDueAmount(tenant);
            const otherBillsCount = tenant.otherBills ? tenant.otherBills.filter(b => !b.paid).length : 0;
            const otherBillsAmount = tenant.otherBills ? tenant.otherBills.filter(b => !b.paid).reduce((sum, b) => sum + b.amount, 0) : 0;
            
            // Check if current month rent is paid
            const now = new Date();
            const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
            const currentMonthPayment = tenant.payments?.find(p => 
                p.date.startsWith(currentMonth) && p.type === 'rent'
            );
            const isCurrentMonthPaid = !!currentMonthPayment;
            
            const profileContent = document.getElementById('tenantProfileContent');
            profileContent.innerHTML = `
                <div class="bg-white dark:bg-gray-700 rounded-lg shadow p-6">
                    <div class="flex items-center space-x-4 mb-6">
                        <div class="w-16 h-16 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                            <span class="text-blue-600 dark:text-blue-400 text-2xl">👤</span>
                        </div>
                        <div>
                            <h2 class="text-2xl font-bold text-gray-900 dark:text-white">${tenant.name}</h2>
                            <p class="text-gray-600 dark:text-gray-300">Tenant ID: ${tenant.id}</p>
                        </div>
                    </div>
                    
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                        <div class="bg-gray-50 dark:bg-gray-600 rounded-lg p-4">
                            <h3 class="font-medium text-gray-900 dark:text-white mb-2">Personal Information</h3>
                            <div class="space-y-2">
                                <p class="text-sm"><span class="font-medium">Phone:</span> ${tenant.phone || 'N/A'}</p>
                                <p class="text-sm"><span class="font-medium">Room:</span> ${tenant.room}</p>
                                <p class="text-sm"><span class="font-medium">Join Date:</span> ${tenant.joinDate}</p>
                            </div>
                        </div>
                        
                        <div class="bg-gray-50 dark:bg-gray-600 rounded-lg p-4">
                            <h3 class="font-medium text-gray-900 dark:text-white mb-2">Financial Information</h3>
                            <div class="space-y-2">
                                <p class="text-sm"><span class="font-medium">Monthly Rent:</span> ₹${tenant.rent}</p>
                                <p class="text-sm"><span class="font-medium">Current Status:</span> 
                                    <span class="${dueAmount > 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}">
                                        ${dueAmount > 0 ? 'Pending' : 'Paid'}
                                    </span>
                                </p>
                                <p class="text-sm"><span class="font-medium">Due Amount:</span> 
                                    <span class="${dueAmount > 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}">
                                        ₹${dueAmount}
                                    </span>
                                </p>
                                <p class="text-sm"><span class="font-medium">Other Bills:</span> 
                                    <span class="${otherBillsCount > 0 ? 'text-orange-600 dark:text-orange-400' : 'text-gray-600 dark:text-gray-300'}">
                                        ${otherBillsCount} (₹${otherBillsAmount})
                                    </span>
                                </p>
                            </div>
                        </div>
                    </div>
                    
                    ${isCurrentMonthPaid ? 
                        `<div class="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-lg p-4 mb-6">
                            <p class="text-green-800 dark:text-green-200">
                                <span class="font-medium">Payment Status:</span> Current month rent paid on ${currentMonthPayment.date}
                            </p>
                        </div>` : 
                        `<div class="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg p-4 mb-6">
                            <p class="text-yellow-800 dark:text-yellow-200">
                                <span class="font-medium">Payment Status:</span> Current month rent not paid yet
                            </p>
                        </div>`}
                    
                    <div class="bg-gray-50 dark:bg-gray-600 rounded-lg p-4">
                        <h3 class="font-medium text-gray-900 dark:text-white mb-3">Other Bills</h3>
                        ${tenant.otherBills && tenant.otherBills.length > 0 ? 
                            `<div class="space-y-3">
                                ${tenant.otherBills.map(bill => {
                                    const isPaid = bill.paid;
                                    const isOverdue = !isPaid && bill.dueDate && new Date(bill.dueDate) < new Date();
                                    return `
                                        <div class="flex justify-between items-center p-3 rounded-lg ${isPaid ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700' : isOverdue ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700' : 'bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-gray-500'}">
                                            <div>
                                                <p class="font-medium text-gray-900 dark:text-white">${bill.description}</p>
                                                <p class="text-sm text-gray-600 dark:text-gray-300">Type: ${bill.type.charAt(0).toUpperCase() + bill.type.slice(1)} | Amount: ₹${bill.amount}</p>
                                                ${bill.dueDate ? `<p class="text-xs ${isPaid ? 'text-green-600' : isOverdue ? 'text-red-600' : 'text-gray-500'}">Due: ${bill.dueDate}</p>` : ''}
                                            </div>
                                            <span class="text-xs font-medium px-2 py-1 rounded-full ${isPaid ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' : isOverdue ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400' : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'}">
                                                ${isPaid ? '✅ Paid' : isOverdue ? '🚨 Overdue' : '⏳ Pending'}
                                            </span>
                                        </div>
                                    `;
                                }).join('')}
                            </div>` : 
                            `<p class="text-gray-600 dark:text-gray-300 text-center py-4">No other bills</p>`}
                    </div>
                </div>
            `;
            
            document.getElementById('tenantProfileModal').classList.remove('hidden');
        }

        // Close Tenant Profile Modal
        function closeTenantProfileModal() {
            document.getElementById('tenantProfileModal').classList.add('hidden');
        }

        // Edit tenant form submission
        document.getElementById('editTenantForm').addEventListener('submit', function(e) {
            e.preventDefault();
            
            const tenant = tenants.find(t => t.id === currentTenantId);
            tenant.name = document.getElementById('editTenantName').value;
            tenant.room = document.getElementById('editRoomNumber').value;
            tenant.rent = parseInt(document.getElementById('editMonthlyRent').value);
            tenant.phone = document.getElementById('editPhoneNumber').value;
            
            localStorage.setItem('tenants', JSON.stringify(tenants));
            
            closeEditTenantModal();
            loadTenants();
            customAlert('Tenant updated successfully!');
        });

        // Delete tenant
        function deleteTenant(tenantId) {
            const tenant = tenants.find(t => t.id === tenantId);
            currentTenantId = tenantId;
            
            document.getElementById('deleteConfirmContent').innerHTML = `
                <p class="text-gray-700 mb-4">Are you sure you want to delete this tenant?</p>
                <div class="bg-gray-50 p-4 rounded-lg">
                    <p><strong>Name:</strong> ${tenant.name}</p>
                    <p><strong>ID:</strong> ${tenant.id}</p>
                    <p><strong>Room:</strong> ${tenant.room}</p>
                    <p><strong>Monthly Rent:</strong> ₹${tenant.rent}</p>
                </div>
                <p class="text-sm text-gray-600 mt-4">This action cannot be undone. The tenant data will be moved to deleted history.</p>
            `;
            
            document.getElementById('deleteConfirmModal').classList.remove('hidden');
        }

        // Close delete confirmation modal
        function closeDeleteConfirmModal() {
            document.getElementById('deleteConfirmModal').classList.add('hidden');
            currentTenantId = null;
        }

        // Confirm delete
        function confirmDelete() {
            const tenant = tenants.find(t => t.id === currentTenantId);
            tenant.deletedDate = new Date().toISOString().split('T')[0];
            
            deletedTenants.push(tenant);
            tenants = tenants.filter(t => t.id !== currentTenantId);
            
            localStorage.setItem('tenants', JSON.stringify(tenants));
            localStorage.setItem('deletedTenants', JSON.stringify(deletedTenants));
            
            closeDeleteConfirmModal();
            loadTenants();
            alert('Tenant deleted successfully!');
        }

        // Update reports data
        function updateReportsData() {
            document.getElementById('totalTenants').textContent = tenants.length;
            
            const monthlyRevenue = tenants.reduce((sum, tenant) => {
                const currentMonth = new Date().toISOString().slice(0, 7);
                const monthlyPayments = tenant.payments?.filter(p => 
                    p.date.startsWith(currentMonth)
                ) || [];
                return sum + monthlyPayments.reduce((pSum, p) => pSum + p.amount, 0);
            }, 0);
            
            document.getElementById('monthlyRevenue').textContent = `₹${monthlyRevenue}`;
            
            const pendingAmount = tenants.reduce((sum, tenant) => sum + calculateDueAmount(tenant), 0);
            document.getElementById('pendingPayments').textContent = `₹${pendingAmount}`;
        }

        // Download reports
        function downloadReport(format) {
            const period = document.getElementById('reportPeriod').value;
            const reportData = generateReportData(period);
            
            if (format === 'pdf') {
                downloadPDFReport(reportData, period);
            } else {
                downloadExcelReport(reportData, period);
            }
        }

        // Generate report data
        function generateReportData(period) {
            const now = new Date();
            let startDate, endDate;
            
            if (period === 'current') {
                startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0);
            } else if (period === 'last') {
                startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
                endDate = new Date(now.getFullYear(), now.getMonth(), 0);
            } else {
                startDate = new Date(now.getFullYear(), 0, 1);
                endDate = new Date(now.getFullYear(), 11, 31);
            }
            
            const data = [];
            tenants.forEach(tenant => {
                const payments = tenant.payments?.filter(p => {
                    const paymentDate = new Date(p.date);
                    return paymentDate >= startDate && paymentDate <= endDate;
                }) || [];
                
                data.push({
                    id: tenant.id,
                    name: tenant.name,
                    room: tenant.room,
                    rent: tenant.rent,
                    totalPaid: payments.reduce((sum, p) => sum + p.amount, 0),
                    payments: payments
                });
            });
            
            return data;
        }

        // Download PDF report
        function downloadPDFReport(data, period) {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            
            // Header
            doc.setFontSize(20);
            doc.text('Rental Management Report', 20, 20);
            
            doc.setFontSize(12);
            doc.text(`Period: ${period.charAt(0).toUpperCase() + period.slice(1)}`, 20, 35);
            doc.text(`Generated: ${new Date().toLocaleDateString()}`, 20, 45);
            
            // Table headers with better formatting
            let y = 65;
            doc.setFontSize(10);
            doc.setFillColor(240, 240, 240); // Light gray background
            doc.setTextColor(0, 0, 0); // Black text
            doc.rect(15, y - 7, 180, 10, 'F'); // Background rectangle
            
            doc.setFont(undefined, 'bold');
            doc.text('ID', 20, y);
            doc.text('Name', 45, y);
            doc.text('Room', 85, y);
            doc.text('Rent (Rs)', 110, y, null, null, 'right');
            doc.text('Paid (Rs)', 135, y, null, null, 'right');
            doc.text('Other Bills', 160, y);
            
            doc.setFont(undefined, 'normal');
            doc.line(15, y + 3, 195, y + 3);
            y += 12;
            
            // Table data with better alignment
            data.forEach((tenant, index) => {
                // Alternate row colors for better readability
                if (index % 2 === 1) {
                    doc.setFillColor(248, 248, 248); // Very light gray
                    doc.rect(15, y - 6, 180, 8, 'F');
                }
                
                const otherBillsAmount = tenant.otherBills ? tenant.otherBills.filter(b => !b.paid).reduce((sum, b) => sum + b.amount, 0) : 0;
                const otherBillsCount = tenant.otherBills ? tenant.otherBills.filter(b => !b.paid).length : 0;
                
                doc.text(tenant.id, 20, y);
                doc.text(tenant.name.substring(0, 15), 45, y);
                doc.text(tenant.room, 85, y);
                doc.text(tenant.rent.toString(), 110, y, null, null, 'right');
                doc.text(tenant.totalPaid.toString(), 135, y, null, null, 'right');
                doc.text(otherBillsCount > 0 ? `${otherBillsCount} (Rs ${otherBillsAmount.toLocaleString()})` : 'None', 160, y);
                
                y += 8;
                
                // Check if we need a new page
                if (y > 270) {
                    doc.addPage();
                    y = 20;
                    
                    // Repeat headers on new page
                    doc.setFillColor(240, 240, 240);
                    doc.rect(15, y - 7, 180, 10, 'F');
                    
                    doc.setFont(undefined, 'bold');
                    doc.text('ID', 20, y);
                    doc.text('Name', 45, y);
                    doc.text('Room', 85, y);
                    doc.text('Rent (Rs)', 110, y, null, null, 'right');
                    doc.text('Paid (Rs)', 135, y, null, null, 'right');
                    doc.text('Other Bills', 160, y);
                    
                    doc.setFont(undefined, 'normal');
                    doc.line(15, y + 3, 195, y + 3);
                    y += 12;
                }
            });
            
            // Summary section with better formatting
            y += 15;
            if (y > 250) {
                doc.addPage();
                y = 20;
            }
            
            doc.setFontSize(14);
            doc.setFont(undefined, 'bold');
            doc.text('Summary', 20, y);
            doc.setFont(undefined, 'normal');
            y += 10;
            
            doc.line(20, y, 195, y);
            y += 10;
            
            const totalRent = data.reduce((sum, t) => sum + t.rent, 0);
            const totalPaid = data.reduce((sum, t) => sum + t.totalPaid, 0);
            const totalOtherBills = data.reduce((sum, t) => {
                return sum + (t.otherBills ? t.otherBills.filter(b => !b.paid).reduce((bSum, b) => bSum + b.amount, 0) : 0);
            }, 0);
            
            doc.setFontSize(12);
            doc.text(`Total Expected Rent:`, 20, y);
            doc.text(`Rs ${totalRent.toLocaleString()}`, 195, y, null, null, 'right');
            y += 10;
            
            doc.text(`Total Collected:`, 20, y);
            doc.text(`Rs ${totalPaid.toLocaleString()}`, 195, y, null, null, 'right');
            y += 10;
            
            doc.text(`Pending Other Bills:`, 20, y);
            doc.text(`Rs ${totalOtherBills.toLocaleString()}`, 195, y, null, null, 'right');
            y += 10;
            
            const collectionRate = totalRent > 0 ? Math.round((totalPaid / totalRent) * 100) : 0;
            doc.text(`Collection Rate:`, 20, y);
            doc.text(`${collectionRate}%`, 195, y, null, null, 'right');
            
            doc.save(`rental-report-${period}-${new Date().toISOString().split('T')[0]}.pdf`);
        }

        // Download Excel report
        function downloadExcelReport(data, period) {
            const ws_data = [
                ['Tenant ID', 'Name', 'Room', 'Monthly Rent', 'Total Paid', 'Other Bills Count', 'Other Bills Amount', 'Total Due', 'Status', 'Phone', 'Join Date', 'Reminders Sent']
            ];
            
            data.forEach(tenant => {
                const otherBillsCount = tenant.otherBills ? tenant.otherBills.filter(b => !b.paid).length : 0;
                const otherBillsAmount = tenant.otherBills ? tenant.otherBills.filter(b => !b.paid).reduce((sum, b) => sum + b.amount, 0) : 0;
                const totalDue = calculateDueAmount(tenants.find(t => t.id === tenant.id));
                
                ws_data.push([
                    tenant.id,
                    tenant.name,
                    tenant.room,
                    tenant.rent,
                    tenant.totalPaid,
                    otherBillsCount,
                    otherBillsAmount,
                    totalDue,
                    totalDue > 0 ? 'Pending' : 'Paid',
                    tenant.phone || 'N/A',
                    tenant.joinDate || 'N/A',
                    tenant.reminderCount || 0
                ]);
            });
            
            // Add summary row
            ws_data.push([]);
            ws_data.push(['SUMMARY']);
            ws_data.push(['Total Tenants', data.length]);
            ws_data.push(['Total Expected Rent', data.reduce((sum, t) => sum + t.rent, 0)]);
            ws_data.push(['Total Collected', data.reduce((sum, t) => sum + t.totalPaid, 0)]);
            ws_data.push(['Total Other Bills Pending', data.reduce((sum, t) => {
                return sum + (t.otherBills ? t.otherBills.filter(b => !b.paid).reduce((bSum, b) => bSum + b.amount, 0) : 0);
            }, 0)]);
            
            const ws = XLSX.utils.aoa_to_sheet(ws_data);
            
            // Set column widths
            ws['!cols'] = [
                {wch: 15}, // Tenant ID
                {wch: 20}, // Name
                {wch: 10}, // Room
                {wch: 12}, // Monthly Rent
                {wch: 12}, // Total Paid
                {wch: 15}, // Other Bills Count
                {wch: 18}, // Other Bills Amount
                {wch: 12}, // Total Due
                {wch: 10}, // Status
                {wch: 15}, // Phone
                {wch: 12}, // Join Date
                {wch: 15}  // Reminders Sent
            ];
            
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'Rental Report');
            
            XLSX.writeFile(wb, `rental-report-${period}-${new Date().toISOString().split('T')[0]}.xlsx`);
        }

        // Load reminders
        function loadReminders() {
            const remindersList = document.getElementById('remindersList');
            remindersList.innerHTML = '';
            
            tenants.forEach(tenant => {
                const dueAmount = calculateDueAmount(tenant);
                if (dueAmount > 0) {
                    // Initialize reminder count if not exists
                    if (!tenant.reminderCount) {
                        tenant.reminderCount = 0;
                    }
                    
                    const isOverdue = tenant.reminderCount >= 3;
                    const cardClass = isOverdue ? 'bg-red-50 border border-red-200' : 'bg-yellow-50 border border-yellow-200';
                    const statusText = isOverdue ? '🚨 OVERDUE' : '⚠️ PENDING';
                    const statusColor = isOverdue ? 'text-red-600' : 'text-yellow-600';
                    
                    const reminderCard = document.createElement('div');
                    reminderCard.className = `${cardClass} rounded-lg p-4`;
                    reminderCard.innerHTML = `
                        <div class="flex justify-between items-center">
                            <div>
                                <div class="flex items-center space-x-2">
                                    <h4 class="font-medium text-gray-900">${tenant.name} (${tenant.id})</h4>
                                    <span class="text-xs font-medium ${statusColor}">${statusText}</span>
                                </div>
                                <p class="text-sm text-gray-600">Room: ${tenant.room} | Due: ₹${dueAmount}</p>
                                <p class="text-sm text-gray-600">Phone: ${tenant.phone}</p>
                                <p class="text-xs text-gray-500">Reminders sent: ${tenant.reminderCount}/3</p>
                            </div>
                            <div class="flex space-x-2">
                                <button onclick="sendReminder('${tenant.id}')" class="${isOverdue ? 'bg-red-600 hover:bg-red-700' : 'bg-yellow-600 hover:bg-yellow-700'} text-white px-3 py-1 rounded text-sm transition-colors">
                                    📱 Send Reminder
                                </button>
                                <button onclick="updatePayment('${tenant.id}')" class="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700 transition-colors">
                                    💰 Mark Paid
                                </button>
                            </div>
                        </div>
                    `;
                    remindersList.appendChild(reminderCard);
                }
            });
            
            if (remindersList.children.length === 0) {
                remindersList.innerHTML = '<p class="text-gray-500 text-center py-8">No pending payments! 🎉</p>';
            }
        }

        // Send reminder
        function sendReminder(tenantId) {
            const tenant = tenants.find(t => t.id === tenantId);
            const dueAmount = calculateDueAmount(tenant);
            
            // Initialize reminder count if not exists
            if (!tenant.reminderCount) {
                tenant.reminderCount = 0;
            }
            
            const reminderType = tenant.reminderCount >= 2 ? 'FINAL NOTICE' : `Reminder #${tenant.reminderCount + 1}`;
            const message = `Dear ${tenant.name}, your rent payment of ₹${dueAmount} is pending. Please make the payment at your earliest convenience.${tenant.reminderCount >= 2 ? ' This is your final notice.' : ''}`;
            
            // Show SMS confirmation modal
            document.getElementById('smsConfirmContent').innerHTML = `
                <div class="space-y-3">
                    <div class="flex items-center space-x-3">
                        <div class="w-10 h-10 bg-whatsapp-primary rounded-full flex items-center justify-center">
                            <span class="text-white">👤</span>
                        </div>
                        <div>
                            <p class="font-medium text-gray-900 dark:text-white">${tenant.name}</p>
                            <p class="text-sm text-gray-600 dark:text-gray-300">ID: ${tenant.id} | Room: ${tenant.room}</p>
                            <p class="text-sm text-gray-600 dark:text-gray-300">Phone: ${tenant.phone}</p>
                        </div>
                    </div>
                    <div class="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg p-3">
                        <p class="text-sm text-red-800 dark:text-red-200">
                            <strong>Due Amount:</strong> ₹${dueAmount}
                        </p>
                        <p class="text-sm text-red-600 dark:text-red-300">
                            <strong>Reminder Type:</strong> ${reminderType}
                        </p>
                        <p class="text-xs text-red-500 dark:text-red-400">
                            Previous reminders sent: ${tenant.reminderCount}/3
                        </p>
                    </div>
                </div>
            `;
            
            document.getElementById('smsMessagePreview').textContent = message;
            
            // Store tenant ID for confirmation
            window.currentReminderTenantId = tenantId;
            
            document.getElementById('smsConfirmModal').classList.remove('hidden');
        }
        
        // Close SMS confirmation modal
        function closeSMSConfirmModal() {
            document.getElementById('smsConfirmModal').classList.add('hidden');
            window.currentReminderTenantId = null;
        }
        
        // Confirm send SMS
        function confirmSendSMS() {
            const tenantId = window.currentReminderTenantId;
            const tenant = tenants.find(t => t.id === tenantId);
            const dueAmount = calculateDueAmount(tenant);
            
            // Increment reminder count
            tenant.reminderCount++;
            
            // Add to reminder history
            if (!tenant.reminderHistory) {
                tenant.reminderHistory = [];
            }
            
            const reminderType = tenant.reminderCount >= 3 ? 'FINAL NOTICE' : `Reminder #${tenant.reminderCount}`;
            const message = document.getElementById('smsMessagePreview').textContent;
            
            const reminderRecord = {
                id: Date.now(),
                type: reminderType,
                message: message,
                amount: dueAmount,
                sentDate: new Date().toISOString().split('T')[0],
                sentTime: new Date().toLocaleTimeString(),
                phone: tenant.phone
            };
            
            tenant.reminderHistory.push(reminderRecord);
            
            // Save updated data
            localStorage.setItem('tenants', JSON.stringify(tenants));
            
            // Close modal
            closeSMSConfirmModal();
            
            // Show SMS notification
            showSMSNotification(tenant.name, tenant.phone, message, reminderType);
            
            // Reload reminders to update the display
            loadReminders();
        }
        
        // Show SMS notification
        function showSMSNotification(name, phone, message, type) {
            const notification = document.createElement('div');
            notification.className = 'sms-notification bg-white dark:bg-gray-800 border border-green-200 dark:border-green-700 rounded-lg shadow-lg p-4';
            notification.innerHTML = `
                <div class="flex items-start space-x-3">
                    <div class="flex-shrink-0">
                        <div class="w-8 h-8 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                            <span class="text-green-600 dark:text-green-400">📱</span>
                        </div>
                    </div>
                    <div class="flex-1">
                        <div class="flex items-center justify-between">
                            <h4 class="text-sm font-medium text-gray-900 dark:text-white">${type} Sent</h4>
                            <button onclick="this.parentElement.parentElement.parentElement.remove()" class="text-gray-400 hover:text-gray-600">
                                <span class="sr-only">Close</span>
                                <svg class="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                                    <path fill-rule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clip-rule="evenodd"></path>
                                </svg>
                            </button>
                        </div>
                        <p class="text-sm text-gray-600 dark:text-gray-300">To: ${name} (${phone})</p>
                        <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">${message.substring(0, 100)}...</p>
                        <p class="text-xs text-green-600 dark:text-green-400 mt-2">✓ SMS sent successfully</p>
                    </div>
                </div>
            `;
            
            document.body.appendChild(notification);
            
            // Auto remove after 5 seconds
            setTimeout(() => {
                if (notification.parentElement) {
                    notification.remove();
                }
            }, 5000);
        }

        // Payment tab management
        function showPaymentTab(tab) {
            // Hide all sections
            document.querySelectorAll('.payment-section').forEach(section => {
                section.classList.add('hidden');
            });
            
            // Remove active class from all tabs
            document.querySelectorAll('.payment-tab').forEach(tabBtn => {
                tabBtn.classList.remove('border-blue-500', 'text-blue-600');
                tabBtn.classList.add('border-transparent', 'text-gray-500');
            });
            
            // Show selected section and activate tab
            if (tab === 'payment') {
                document.getElementById('paymentSection').classList.remove('hidden');
                document.getElementById('paymentTab').classList.remove('border-transparent', 'text-gray-500');
                document.getElementById('paymentTab').classList.add('border-blue-500', 'text-blue-600');
                document.getElementById('processPaymentBtn').classList.remove('hidden');
            } else {
                document.getElementById('billsSection').classList.remove('hidden');
                document.getElementById('billsTab').classList.remove('border-transparent', 'text-gray-500');
                document.getElementById('billsTab').classList.add('border-blue-500', 'text-blue-600');
                document.getElementById('processPaymentBtn').classList.add('hidden');
                loadCurrentBills(); // Make sure to load bills when switching to bills tab
            }
        }

        // Process payment
        function processPayment() {
            const tenant = tenants.find(t => t.id === currentTenantId);
            const paymentType = document.getElementById('paymentType').value;
            const amount = parseInt(document.getElementById('paymentAmount').value);
            const method = document.getElementById('paymentMethod').value;
            const notes = document.getElementById('paymentNotes').value;
            
            const payment = {
                id: Date.now(),
                type: paymentType,
                amount: amount,
                method: method,
                notes: notes,
                date: new Date().toISOString().split('T')[0],
                timestamp: new Date().toISOString()
            };
            
            if (!tenant.payments) {
                tenant.payments = [];
            }
            
            tenant.payments.push(payment);
            
            // Log admin activity
            logAdminActivity(tenant.id, `Payment of ₹${amount} recorded for ${paymentType}`, 'payment');
            
            // If it's an other bill, mark it as paid
            if (paymentType !== 'rent' && tenant.otherBills) {
                const bill = tenant.otherBills.find(b => b.type === paymentType && !b.paid);
                if (bill) {
                    bill.paid = true;
                    bill.paidDate = new Date().toISOString().split('T')[0];
                    logAdminActivity(tenant.id, `Bill '${bill.description}' marked as paid`, 'bill');
                }
            }
            
            localStorage.setItem('tenants', JSON.stringify(tenants));
            
            alert('Payment updated successfully!');
            closePaymentModal();
            loadTenants();
        }

        // Mark current month rent as unpaid
        function markAsUnpaid(tenantId) {
            if (!confirm('Are you sure you want to mark this month\'s rent as unpaid? This will remove the payment record for the current month.')) {
                return;
            }
            
            const tenant = tenants.find(t => t.id === tenantId);
            if (!tenant) return;
            
            // Get current month
            const now = new Date();
            const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
            
            // Find and remove current month rent payment
            const paymentIndex = tenant.payments?.findIndex(p => 
                p.date.startsWith(currentMonth) && p.type === 'rent'
            );
            
            if (paymentIndex !== -1 && paymentIndex !== undefined) {
                const paymentAmount = tenant.payments[paymentIndex].amount;
                tenant.payments.splice(paymentIndex, 1);
                localStorage.setItem('tenants', JSON.stringify(tenants));
                
                // Log admin activity
                logAdminActivity(tenantId, `Payment of ₹${paymentAmount} reversed for current month rent`, 'reversal');
                
                loadTenants();
                alert('Payment status successfully reverted to unpaid!');
            } else {
                alert('No payment record found for current month.');
            }
        }

        // Add other bill
        function addOtherBill() {
            const tenant = tenants.find(t => t.id === currentTenantId);
            const billType = document.getElementById('newBillType').value;
            const amount = parseInt(document.getElementById('newBillAmount').value);
            const description = document.getElementById('newBillDescription').value;
            const dueDate = document.getElementById('newBillDueDate').value;
            
            if (!amount || amount <= 0) {
                alert('Please enter a valid amount');
                return;
            }
            
            if (!tenant.otherBills) {
                tenant.otherBills = [];
            }
            
            const newBill = {
                id: Date.now(),
                type: billType,
                amount: amount,
                description: description || `${billType.charAt(0).toUpperCase() + billType.slice(1)} bill`,
                dueDate: dueDate,
                paid: false,
                createdDate: new Date().toISOString().split('T')[0]
            };
            
            tenant.otherBills.push(newBill);
            
            // Log admin activity
            logAdminActivity(tenant.id, `New bill added: ${description || billType} - ₹${amount}`, 'bill');
            
            localStorage.setItem('tenants', JSON.stringify(tenants));
            
            // Clear form
            document.getElementById('newBillAmount').value = '';
            document.getElementById('newBillDescription').value = '';
            document.getElementById('newBillDueDate').value = '';
            
            loadCurrentBills();
            alert('Bill added successfully!');
        }

        // Mark bill as paid
        function markBillPaid(billId) {
            const tenant = tenants.find(t => t.id === currentTenantId);
            const bill = tenant.otherBills.find(b => b.id === billId);
            
            if (bill) {
                bill.paid = true;
                bill.paidDate = new Date().toISOString().split('T')[0];
                
                // Add to payment history
                const payment = {
                    id: Date.now(),
                    type: bill.type,
                    amount: bill.amount,
                    method: 'cash',
                    notes: `Payment for: ${bill.description}`,
                    date: new Date().toISOString().split('T')[0],
                    timestamp: new Date().toISOString()
                };
                
                if (!tenant.payments) {
                    tenant.payments = [];
                }
                tenant.payments.push(payment);
                
                // Log admin activity
                logAdminActivity(tenant.id, `Bill '${bill.description}' marked as paid - ₹${bill.amount}`, 'bill');
                
                localStorage.setItem('tenants', JSON.stringify(tenants));
                loadCurrentBills();
                alert('Bill marked as paid!');
            }
        }

        // Delete bill
        function deleteBill(billId) {
            if (confirm('Are you sure you want to delete this bill?')) {
                const tenant = tenants.find(t => t.id === currentTenantId);
                const bill = tenant.otherBills.find(b => b.id === billId);
                
                if (bill) {
                    // Log admin activity before deletion
                    logAdminActivity(tenant.id, `Bill '${bill.description}' deleted - ₹${bill.amount}`, 'bill');
                    
                    tenant.otherBills = tenant.otherBills.filter(b => b.id !== billId);
                    localStorage.setItem('tenants', JSON.stringify(tenants));
                    loadCurrentBills();
                    alert('Bill deleted successfully!');
                }
            }
        }

        // Load current bills
        function loadCurrentBills() {
            const tenant = tenants.find(t => t.id === currentTenantId);
            const billsList = document.getElementById('currentBillsList');
            billsList.innerHTML = '';
            
            if (!tenant.otherBills || tenant.otherBills.length === 0) {
                billsList.innerHTML = '<p class="text-gray-500 text-center py-4">No bills added yet</p>';
                return;
            }
            
            tenant.otherBills.forEach(bill => {
                const billCard = document.createElement('div');
                const isPaid = bill.paid;
                const isOverdue = !isPaid && bill.dueDate && new Date(bill.dueDate) < new Date();
                
                billCard.className = `border rounded-lg p-3 ${isPaid ? 'bg-green-50 border-green-200' : isOverdue ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'}`;
                billCard.innerHTML = `
                    <div class="flex justify-between items-center">
                        <div>
                            <h5 class="font-medium text-gray-900">${bill.description}</h5>
                            <p class="text-sm text-gray-600">Type: ${bill.type.charAt(0).toUpperCase() + bill.type.slice(1)}</p>
                            <p class="text-sm text-gray-600">Amount: ₹${bill.amount}</p>
                            ${bill.dueDate ? `<p class="text-sm text-gray-600">Due: ${bill.dueDate}</p>` : ''}
                            <p class="text-xs ${isPaid ? 'text-green-600' : isOverdue ? 'text-red-600' : 'text-yellow-600'}">
                                ${isPaid ? '✅ Paid' : isOverdue ? '🚨 Overdue' : '⏳ Pending'}
                            </p>
                        </div>
                        <div class="flex space-x-2">
                            ${!isPaid ? `<button onclick="markBillPaid(${bill.id})" class="bg-green-600 text-white px-2 py-1 rounded text-xs hover:bg-green-700">Mark Paid</button>` : ''}
                            <button onclick="deleteBill(${bill.id})" class="bg-red-600 text-white px-2 py-1 rounded text-xs hover:bg-red-700">Delete</button>
                        </div>
                    </div>
                `;
                billsList.appendChild(billCard);
            });
        }

        // Log admin activity
        function logAdminActivity(tenantId, action, type) {
            const tenant = tenants.find(t => t.id === tenantId);
            if (!tenant) return;
            
            if (!tenant.adminActivity) {
                tenant.adminActivity = [];
            }
            
            const activity = {
                id: Date.now(),
                timestamp: new Date().toISOString(),
                date: new Date().toISOString().split('T')[0],
                time: new Date().toLocaleTimeString(),
                action: action,
                type: type,
                admin: currentUser?.username || 'Admin'
            };
            
            tenant.adminActivity.push(activity);
        }

        // Load tenant data
        function loadTenantData() {
            const tenant = currentUser.data;
            document.getElementById('tenantWelcome').textContent = `Welcome, ${tenant.name}`;
            
            // Load current status
            const statusDiv = document.getElementById('tenantStatus');
            const dueAmount = calculateDueAmount(tenant);
            
            statusDiv.innerHTML = `
                <div class="space-y-3">
                    <div class="flex items-center space-x-2">
                        <div class="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                            <span class="text-blue-600 dark:text-blue-400">👤</span>
                        </div>
                        <div>
                            <p class="font-medium text-gray-900 dark:text-white">${tenant.name}</p>
                            <p class="text-sm text-gray-500 dark:text-gray-400">ID: ${tenant.id}</p>
                        </div>
                    </div>
                    
                    <div class="grid grid-cols-2 gap-4">
                        <div class="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                            <p class="text-sm text-gray-600 dark:text-gray-300">Room</p>
                            <p class="font-semibold text-gray-900 dark:text-white">${tenant.room}</p>
                        </div>
                        <div class="bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                            <p class="text-sm text-gray-600 dark:text-gray-300">Monthly Rent</p>
                            <p class="font-semibold text-gray-900 dark:text-white">₹${tenant.rent}</p>
                        </div>
                    </div>
                    
                    <div class="bg-gradient-to-r ${dueAmount > 0 ? 'from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20' : 'from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20'} rounded-lg p-4">
                        <p class="text-sm font-medium ${dueAmount > 0 ? 'text-red-800 dark:text-red-200' : 'text-green-800 dark:text-green-200'}">Payment Status</p>
                        <p class="text-lg font-bold ${dueAmount > 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}">
                            ${dueAmount > 0 ? `₹${dueAmount} Due` : 'All Paid ✅'}
                        </p>
                    </div>
                    
                    <div class="text-sm text-gray-600 dark:text-gray-300">
                        <p><strong>Join Date:</strong> ${tenant.joinDate}</p>
                        <p><strong>Phone:</strong> ${tenant.phone}</p>
                        ${tenant.reminderCount ? `<p><strong>Reminders Sent:</strong> ${tenant.reminderCount}/3</p>` : ''}
                    </div>
                </div>
            `;
            
            // Load payment history
            const historyDiv = document.getElementById('tenantPaymentHistory');
            historyDiv.innerHTML = '';
            
            // Add reminder history section
            if (tenant.reminderHistory && tenant.reminderHistory.length > 0) {
                const reminderSection = document.createElement('div');
                reminderSection.className = 'mb-6';
                reminderSection.innerHTML = `
                    <h3 class="text-lg font-medium text-gray-900 dark:text-white mb-3">📱 SMS Reminders Received</h3>
                    <div class="space-y-2">
                        ${tenant.reminderHistory.slice(-3).reverse().map(reminder => `
                            <div class="border border-orange-200 dark:border-orange-700 bg-orange-50 dark:bg-orange-900/20 rounded-lg p-3">
                                <div class="flex justify-between items-start">
                                    <div>
                                        <p class="font-medium text-orange-800 dark:text-orange-200">${reminder.type}</p>
                                        <p class="text-sm text-orange-600 dark:text-orange-300">Amount: ₹${reminder.amount}</p>
                                        <p class="text-xs text-orange-500 dark:text-orange-400">${reminder.sentDate} at ${reminder.sentTime}</p>
                                    </div>
                                    <span class="text-orange-600 dark:text-orange-400">📱</span>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `;
                historyDiv.appendChild(reminderSection);
            }
            
            // Add admin activity section
            if (tenant.adminActivity && tenant.adminActivity.length > 0) {
                const activitySection = document.createElement('div');
                activitySection.className = 'mb-6';
                activitySection.innerHTML = `
                    <h3 class="text-lg font-medium text-gray-900 dark:text-white mb-3">📋 Admin Activities</h3>
                    <div class="space-y-2">
                        ${tenant.adminActivity.slice(-5).reverse().map(activity => `
                            <div class="border border-blue-200 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-3">
                                <div class="flex justify-between items-start">
                                    <div>
                                        <p class="font-medium text-blue-800 dark:text-blue-200">${activity.action}</p>
                                        <p class="text-xs text-blue-600 dark:text-blue-300">${activity.date} at ${activity.time}</p>
                                    </div>
                                    <span class="text-blue-600 dark:text-blue-400">
                                        ${activity.type === 'payment' ? '💰' : activity.type === 'bill' ? '📋' : activity.type === 'reversal' ? '↩️' : '📋'}
                                    </span>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `;
                historyDiv.appendChild(activitySection);
            }
            
            // Add payment history section
            const paymentSection = document.createElement('div');
            paymentSection.innerHTML = '<h3 class="text-lg font-medium text-gray-900 dark:text-white mb-3">💰 Payment History</h3>';
            
            if (tenant.payments && tenant.payments.length > 0) {
                const paymentsContainer = document.createElement('div');
                paymentsContainer.className = 'space-y-3';
                
                tenant.payments.sort((a, b) => new Date(b.date) - new Date(a.date)).forEach(payment => {
                    const paymentCard = document.createElement('div');
                    paymentCard.className = 'border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 rounded-lg p-3 card-hover';
                    paymentCard.innerHTML = `
                        <div class="flex justify-between items-center">
                            <div>
                                <div class="flex items-center space-x-2">
                                    <span class="w-2 h-2 bg-green-500 rounded-full"></span>
                                    <p class="font-medium text-gray-900 dark:text-white">${payment.type.charAt(0).toUpperCase() + payment.type.slice(1)}</p>
                                </div>
                                <p class="text-sm text-gray-600 dark:text-gray-300">${payment.date}</p>
                                ${payment.notes ? `<p class="text-sm text-gray-500 dark:text-gray-400">${payment.notes}</p>` : ''}
                            </div>
                            <div class="text-right">
                                <p class="font-bold text-green-600 dark:text-green-400">₹${payment.amount}</p>
                                <p class="text-sm text-gray-500 dark:text-gray-400">${payment.method}</p>
                            </div>
                        </div>
                    `;
                    paymentsContainer.appendChild(paymentCard);
                });
                
                paymentSection.appendChild(paymentsContainer);
            } else {
                const noPayments = document.createElement('p');
                noPayments.className = 'text-gray-500 dark:text-gray-400 text-center py-8 bg-gray-50 dark:bg-gray-700 rounded-lg';
                noPayments.textContent = 'No payment history yet';
                paymentSection.appendChild(noPayments);
            }
            
            historyDiv.appendChild(paymentSection);
        }

        // Download tenant report
        function downloadTenantReport() {
            const tenant = currentUser.data;
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            
            // Header
            doc.setFontSize(20);
            doc.text('Tenant Payment History Report', 20, 20);
            
            doc.setFontSize(12);
            doc.text(`Tenant: ${tenant.name} (${tenant.id})`, 20, 40);
            doc.text(`Room: ${tenant.room} | Monthly Rent: Rs ${tenant.rent.toLocaleString()}`, 20, 50);
            doc.text(`Phone: ${tenant.phone} | Join Date: ${tenant.joinDate}`, 20, 60);
            doc.text(`Generated: ${new Date().toLocaleDateString()}`, 20, 70);
            
            let y = 90;
            
            // Payment History Table
            doc.setFontSize(14);
            doc.setFont(undefined, 'bold');
            doc.text('Payment History:', 20, y);
            doc.setFont(undefined, 'normal');
            y += 15;
            
            if (tenant.payments && tenant.payments.length > 0) {
                // Table headers with better formatting
                doc.setFontSize(10);
                doc.setFillColor(240, 240, 240);
                doc.rect(15, y - 7, 180, 10, 'F');
                
                doc.setFont(undefined, 'bold');
                doc.text('Date', 20, y);
                doc.text('Type', 50, y);
                doc.text('Amount (Rs)', 100, y, null, null, 'right');
                doc.text('Method', 130, y);
                doc.text('Notes', 160, y);
                
                doc.setFont(undefined, 'normal');
                doc.line(15, y + 3, 195, y + 3);
                y += 12;
                
                // Sort payments by date (newest first)
                const sortedPayments = [...tenant.payments].sort((a, b) => new Date(b.date) - new Date(a.date));
                
                // Table data with better alignment
                sortedPayments.forEach((payment, index) => {
                    // Alternate row colors
                    if (index % 2 === 1) {
                        doc.setFillColor(248, 248, 248);
                        doc.rect(15, y - 6, 180, 8, 'F');
                    }
                    
                    doc.text(payment.date, 20, y);
                    doc.text(payment.type, 50, y);
                    doc.text(payment.amount.toLocaleString(), 100, y, null, null, 'right');
                    doc.text(payment.method, 130, y);
                    doc.text((payment.notes || '').substring(0, 20), 160, y);
                    
                    y += 8;
                    
                    // Check if we need a new page
                    if (y > 270) {
                        doc.addPage();
                        y = 20;
                        
                        // Repeat headers
                        doc.setFillColor(240, 240, 240);
                        doc.rect(15, y - 7, 180, 10, 'F');
                        
                        doc.setFont(undefined, 'bold');
                        doc.text('Date', 20, y);
                        doc.text('Type', 50, y);
                        doc.text('Amount (Rs)', 100, y, null, null, 'right');
                        doc.text('Method', 130, y);
                        doc.text('Notes', 160, y);
                        
                        doc.setFont(undefined, 'normal');
                        doc.line(15, y + 3, 195, y + 3);
                        y += 12;
                    }
                });
                
                // Summary section
                y += 15;
                if (y > 250) {
                    doc.addPage();
                    y = 20;
                }
                
                doc.setFontSize(14);
                doc.setFont(undefined, 'bold');
                doc.text('Payment Summary:', 20, y);
                doc.setFont(undefined, 'normal');
                y += 10;
                
                doc.line(20, y, 195, y);
                y += 10;
                
                const totalPaid = tenant.payments.reduce((sum, p) => sum + p.amount, 0);
                const rentPayments = tenant.payments.filter(p => p.type === 'rent');
                const otherPayments = tenant.payments.filter(p => p.type !== 'rent');
                
                doc.setFontSize(12);
                doc.text(`Total Payments Made:`, 20, y);
                doc.text(`Rs ${totalPaid.toLocaleString()}`, 195, y, null, null, 'right');
                y += 10;
                
                doc.text(`Rent Payments:`, 20, y);
                doc.text(`${rentPayments.length} (Rs ${rentPayments.reduce((sum, p) => sum + p.amount, 0).toLocaleString()})`, 195, y, null, null, 'right');
                y += 10;
                
                doc.text(`Other Payments:`, 20, y);
                doc.text(`${otherPayments.length} (Rs ${otherPayments.reduce((sum, p) => sum + p.amount, 0).toLocaleString()})`, 195, y, null, null, 'right');
                y += 10;
                
                const currentDue = calculateDueAmount(tenant);
                doc.text(`Current Due Amount:`, 20, y);
                doc.text(`Rs ${currentDue.toLocaleString()}`, 195, y, null, null, 'right');
                
            } else {
                doc.setFontSize(12);
                doc.text('No payment history available', 20, y);
            }
            
            // Other Bills Section
            if (tenant.otherBills && tenant.otherBills.length > 0) {
                y += 30;
                if (y > 250) {
                    doc.addPage();
                    y = 20;
                }
                
                doc.setFontSize(14);
                doc.setFont(undefined, 'bold');
                doc.text('Other Bills:', 20, y);
                doc.setFont(undefined, 'normal');
                y += 15;
                
                // Table headers
                doc.setFontSize(10);
                doc.setFillColor(240, 240, 240);
                doc.rect(15, y - 7, 180, 10, 'F');
                
                doc.setFont(undefined, 'bold');
                doc.text('Type', 20, y);
                doc.text('Description', 50, y);
                doc.text('Amount (Rs)', 100, y, null, null, 'right');
                doc.text('Status', 130, y);
                doc.text('Due Date', 160, y);
                
                doc.setFont(undefined, 'normal');
                doc.line(15, y + 3, 195, y + 3);
                y += 12;
                
                // Table data
                tenant.otherBills.forEach((bill, index) => {
                    // Alternate row colors
                    if (index % 2 === 1) {
                        doc.setFillColor(248, 248, 248);
                        doc.rect(15, y - 6, 180, 8, 'F');
                    }
                    
                    doc.text(bill.type, 20, y);
                    doc.text(bill.description.substring(0, 20), 50, y);
                    doc.text(bill.amount.toLocaleString(), 100, y, null, null, 'right');
                    doc.text(bill.paid ? 'Paid' : 'Pending', 130, y);
                    doc.text(bill.dueDate || 'N/A', 160, y);
                    
                    y += 8;
                });
            }
            
            doc.save(`payment-history-${tenant.id}-${new Date().toISOString().split('T')[0]}.pdf`);
        }

        // Initialize the application
        document.addEventListener('DOMContentLoaded', function() {
            // Add some sample data if none exists
            if (tenants.length === 0) {
                const today = new Date().toISOString().split('T')[0];
                const lastMonth = new Date();
                lastMonth.setMonth(lastMonth.getMonth() - 1);
                const lastMonthDate = lastMonth.toISOString().split('T')[0];
                
                // Sample tenant who joined last month (has paid last month, current month pending)
                const sampleTenant1 = {
                    id: generateTenantId(),
                    name: 'John Doe',
                    room: 'A101',
                    rent: 15000,
                    phone: '9876543210',
                    joinDate: lastMonthDate, // Joined last month
                    payments: [
                        {
                            id: 1,
                            type: 'rent',
                            amount: 15000,
                            method: 'cash',
                            notes: 'Last month rent payment',
                            date: lastMonthDate,
                            timestamp: new Date().toISOString()
                        }
                    ],
                    otherBills: [
                        {
                            id: 1001,
                            type: 'electricity',
                            amount: 2500,
                            description: 'Electricity bill for current month',
                            dueDate: today,
                            paid: false,
                            createdDate: today
                        },
                        {
                            id: 1002,
                            type: 'maintenance',
                            amount: 1000,
                            description: 'Monthly maintenance charges',
                            dueDate: today,
                            paid: false,
                            createdDate: today
                        }
                    ],
                    reminderCount: 1,
                    reminderHistory: [],
                    adminActivity: [
                        {
                            id: 101,
                            timestamp: new Date().toISOString(),
                            date: lastMonthDate,
                            time: '10:30:00',
                            action: 'Initial rent payment recorded - ₹15000',
                            type: 'payment',
                            admin: 'admin'
                        },
                        {
                            id: 102,
                            timestamp: new Date().toISOString(),
                            date: today,
                            time: '09:15:00',
                            action: 'Electricity bill added - ₹2500',
                            type: 'bill',
                            admin: 'admin'
                        }
                    ]
                };
                
                // Sample tenant who joined today (no rent due yet)
                const sampleTenant2 = {
                    id: generateTenantId(),
                    name: 'Jane Smith',
                    room: 'B202',
                    rent: 12000,
                    phone: '9876543211',
                    joinDate: today, // Joined today
                    payments: [],
                    otherBills: [],
                    reminderCount: 0,
                    reminderHistory: [],
                    adminActivity: [
                        {
                            id: 201,
                            timestamp: new Date().toISOString(),
                            date: today,
                            time: '11:45:00',
                            action: 'Tenant account created',
                            type: 'system',
                            admin: 'admin'
                        }
                    ]
                };
                
                // Sample tenant with current month paid
                const sampleTenant3 = {
                    id: generateTenantId(),
                    name: 'Mike Johnson',
                    room: 'C303',
                    rent: 18000,
                    phone: '9876543212',
                    joinDate: lastMonthDate,
                    payments: [
                        {
                            id: 2,
                            type: 'rent',
                            amount: 18000,
                            method: 'online',
                            notes: 'Last month rent',
                            date: lastMonthDate,
                            timestamp: new Date().toISOString()
                        },
                        {
                            id: 3,
                            type: 'rent',
                            amount: 18000,
                            method: 'online',
                            notes: 'Current month rent',
                            date: today,
                            timestamp: new Date().toISOString()
                        }
                    ],
                    otherBills: [],
                    reminderCount: 0,
                    reminderHistory: [],
                    adminActivity: [
                        {
                            id: 301,
                            timestamp: new Date().toISOString(),
                            date: lastMonthDate,
                            time: '14:20:00',
                            action: 'Last month rent payment recorded - ₹18000',
                            type: 'payment',
                            admin: 'admin'
                        },
                        {
                            id: 302,
                            timestamp: new Date().toISOString(),
                            date: today,
                            time: '16:10:00',
                            action: 'Current month rent payment recorded - ₹18000',
                            type: 'payment',
                            admin: 'admin'
                        }
                    ]
                };
                
                tenants.push(sampleTenant1, sampleTenant2, sampleTenant3);
                localStorage.setItem('tenants', JSON.stringify(tenants));
            }
        });
    });
})(window, document, undefined);
