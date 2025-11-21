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
        function customAlert(message, title = 'Information') {
            const alertModal = document.getElementById('customAlertModal');
            const alertTitle = document.getElementById('customAlertTitle');
            const alertMessage = document.getElementById('customAlertMessage');
            
            if (alertModal && alertTitle && alertMessage) {
                alertTitle.textContent = title;
                alertMessage.textContent = message;
                alertModal.classList.remove('hidden');
            } else {
                // Fallback to browser alert if elements not found
                alert(`${title}: ${message}`);
            }
        }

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
        function showAdminSection(section, event) {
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
            
            if (event && event.target) {
                event.target.classList.remove('border-transparent', 'text-gray-500', 'dark:text-gray-300');
                event.target.classList.add('border-whatsapp-primary', 'text-whatsapp-primary');
            }
            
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
                        <input type="checkbox" class="tenant-checkbox h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500" data-tenant-id="${tenant.id}">
                    </td>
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
                            <button onclick="deleteTenant('${tenant.id}')" class="bg-red-100 hover:bg-red-200 dark:bg-red-900/20 dark:hover:bg-red-900/40 text-red-700 dark:text-red-400 px-3 py-1 rounded-full text-xs transition-colors">
                                🗑️ Delete
                            </button>
                        </div>
                    </td>
                `;
                tbody.appendChild(row);
            });
            
            // Add event listeners for checkboxes
            setTimeout(() => {
                setupTenantCheckboxEventListeners();
            }, 0);
        }

        // Set up event listeners for tenant checkboxes
        function setupTenantCheckboxEventListeners() {
            // Select All checkbox
            const selectAllCheckbox = document.getElementById('selectAllCheckbox');
            const tenantCheckboxes = document.querySelectorAll('.tenant-checkbox');
            const bulkDeleteBtn = document.getElementById('bulkDeleteBtn');
            
            // Remove any existing event listeners to prevent duplicates
            if (selectAllCheckbox) {
                selectAllCheckbox.removeEventListener('change', handleSelectAllChange);
                selectAllCheckbox.addEventListener('change', handleSelectAllChange);
            }
            
            // Remove any existing event listeners from individual checkboxes
            tenantCheckboxes.forEach(checkbox => {
                checkbox.removeEventListener('change', handleTenantCheckboxChange);
                checkbox.addEventListener('change', handleTenantCheckboxChange);
            });
            
            // Bulk delete button
            if (bulkDeleteBtn) {
                bulkDeleteBtn.removeEventListener('click', bulkDeleteTenants);
                bulkDeleteBtn.addEventListener('click', bulkDeleteTenants);
            }
        }
        
        // Handle Select All checkbox change
        function handleSelectAllChange(event) {
            const tenantCheckboxes = document.querySelectorAll('.tenant-checkbox');
            
            tenantCheckboxes.forEach(checkbox => {
                checkbox.checked = event.target.checked;
            });
            
            // Reset indeterminate state when user explicitly checks/unchecks select all
            event.target.indeterminate = false;
            toggleBulkDeleteButton();
        }
        
        // Handle individual tenant checkbox change
        function handleTenantCheckboxChange() {
            const selectAllCheckbox = document.getElementById('selectAllCheckbox');
            const tenantCheckboxes = document.querySelectorAll('.tenant-checkbox');
            
            // Update select all checkbox state
            if (selectAllCheckbox) {
                const allChecked = Array.from(tenantCheckboxes).every(cb => cb.checked);
                const anyChecked = Array.from(tenantCheckboxes).some(cb => cb.checked);
                selectAllCheckbox.checked = allChecked;
                // Set indeterminate state when some but not all checkboxes are checked
                selectAllCheckbox.indeterminate = !allChecked && anyChecked;
            }
            
            toggleBulkDeleteButton();
        }
        
        // Toggle bulk delete button visibility
        function toggleBulkDeleteButton() {
            const tenantCheckboxes = document.querySelectorAll('.tenant-checkbox');
            const bulkDeleteBtn = document.getElementById('bulkDeleteBtn');
            
            if (bulkDeleteBtn) {
                const anyChecked = Array.from(tenantCheckboxes).some(cb => cb.checked);
                bulkDeleteBtn.classList.toggle('hidden', !anyChecked);
            }
        }
        
        // Handle select all for deleted tenants
        function setupDeletedTenantCheckboxEventListeners() {
            // Select All checkbox for deleted tenants
            const selectAllDeletedCheckbox = document.getElementById('selectAllDeletedCheckbox');
            const deletedTenantCheckboxes = document.querySelectorAll('.deleted-tenant-checkbox');
            const bulkRestoreBtn = document.getElementById('bulkRestoreBtn');
            const bulkPermanentDeleteBtn = document.getElementById('bulkPermanentDeleteBtn');
            
            // Remove any existing event listeners to prevent duplicates
            if (selectAllDeletedCheckbox) {
                selectAllDeletedCheckbox.removeEventListener('change', handleSelectAllDeletedChange);
                selectAllDeletedCheckbox.addEventListener('change', handleSelectAllDeletedChange);
            }
            
            // Remove any existing event listeners from individual checkboxes
            deletedTenantCheckboxes.forEach(checkbox => {
                checkbox.removeEventListener('change', handleDeletedTenantCheckboxChange);
                checkbox.addEventListener('change', handleDeletedTenantCheckboxChange);
            });
            
            // Bulk restore button
            if (bulkRestoreBtn) {
                bulkRestoreBtn.removeEventListener('click', bulkRestoreTenants);
                bulkRestoreBtn.addEventListener('click', bulkRestoreTenants);
            }
            
            // Bulk permanent delete button
            if (bulkPermanentDeleteBtn) {
                bulkPermanentDeleteBtn.removeEventListener('click', bulkPermanentlyDeleteTenants);
                bulkPermanentDeleteBtn.addEventListener('click', bulkPermanentlyDeleteTenants);
            }
        }
        
        // Handle Select All deleted checkbox change
        function handleSelectAllDeletedChange(event) {
            const deletedTenantCheckboxes = document.querySelectorAll('.deleted-tenant-checkbox');
            
            deletedTenantCheckboxes.forEach(checkbox => {
                checkbox.checked = event.target.checked;
            });
            
            // Reset indeterminate state when user explicitly checks/unchecks select all
            event.target.indeterminate = false;
            toggleBulkDeletedButtons();
        }
        
        // Handle individual deleted tenant checkbox change
        function handleDeletedTenantCheckboxChange() {
            const selectAllDeletedCheckbox = document.getElementById('selectAllDeletedCheckbox');
            const deletedTenantCheckboxes = document.querySelectorAll('.deleted-tenant-checkbox');
            
            // Update select all checkbox state
            if (selectAllDeletedCheckbox) {
                const allChecked = Array.from(deletedTenantCheckboxes).every(cb => cb.checked);
                const anyChecked = Array.from(deletedTenantCheckboxes).some(cb => cb.checked);
                selectAllDeletedCheckbox.checked = allChecked;
                // Set indeterminate state when some but not all checkboxes are checked
                selectAllDeletedCheckbox.indeterminate = !allChecked && anyChecked;
            }
            
            toggleBulkDeletedButtons();
        }
        
        // Toggle bulk buttons visibility for deleted tenants
        function toggleBulkDeletedButtons() {
            const deletedTenantCheckboxes = document.querySelectorAll('.deleted-tenant-checkbox');
            const bulkRestoreBtn = document.getElementById('bulkRestoreBtn');
            const bulkPermanentDeleteBtn = document.getElementById('bulkPermanentDeleteBtn');
            
            if (bulkRestoreBtn && bulkPermanentDeleteBtn) {
                const anyChecked = Array.from(deletedTenantCheckboxes).some(cb => cb.checked);
                bulkRestoreBtn.classList.toggle('hidden', !anyChecked);
                bulkPermanentDeleteBtn.classList.toggle('hidden', !anyChecked);
            }
        }
        
        // Permanently delete tenant
        function permanentlyDeleteTenant(tenantId) {
            customConfirm('Are you sure you want to permanently delete this tenant? This action cannot be undone.', 'Confirm Permanent Delete', function() {
                deletedTenants = deletedTenants.filter(t => t.id !== tenantId);
                localStorage.setItem('deletedTenants', JSON.stringify(deletedTenants));
                loadDeletedTenants();
                customAlert('Tenant permanently deleted!', 'Success');
            });
        }
        
        // Bulk delete tenants
        function bulkDeleteTenants() {
            const tenantCheckboxes = document.querySelectorAll('.tenant-checkbox:checked');
            const tenantIds = Array.from(tenantCheckboxes).map(cb => cb.dataset.tenantId);
            
            if (tenantIds.length === 0) {
                customAlert('Please select at least one tenant to delete.', 'No Tenants Selected');
                return;
            }
            
            customConfirm(`Are you sure you want to delete ${tenantIds.length} tenant(s)? This action cannot be undone.`, 'Confirm Bulk Delete', function() {
                tenantIds.forEach(tenantId => {
                    const tenant = tenants.find(t => t.id === tenantId);
                    if (tenant) {
                        // Create a deep copy of the tenant object to avoid reference issues
                        const tenantCopy = JSON.parse(JSON.stringify(tenant));
                        tenantCopy.deletedDate = new Date().toISOString().split('T')[0];
                        
                        deletedTenants.push(tenantCopy);
                        tenants = tenants.filter(t => t.id !== tenantId);
                        
                        // Log admin activity
                        logAdminActivity(tenantId, `Tenant deleted by admin`, 'tenant_deletion');
                        
                        // Notify tenant of deletion with specific information
                        notifyTenantOfUpdate(tenant, `Your tenant profile has been deleted by admin. Tenant ID: ${tenant.id}, Name: ${tenant.name}`);
                    }
                });
                
                localStorage.setItem('tenants', JSON.stringify(tenants));
                localStorage.setItem('deletedTenants', JSON.stringify(deletedTenants));
                
                loadTenants();
                customAlert(`${tenantIds.length} tenant(s) deleted successfully!`, 'Success');
                
                // Reset select all checkbox
                const selectAllCheckbox = document.getElementById('selectAllCheckbox');
                if (selectAllCheckbox) {
                    selectAllCheckbox.checked = false;
                    selectAllCheckbox.indeterminate = false;
                }
                
                toggleBulkDeleteButton();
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
        
        // Get list of unpaid months
        function getUnpaidMonths(tenant) {
            const now = new Date();
            const joinDate = new Date(tenant.joinDate);
            const unpaidMonths = [];
            
            // Calculate months since joining
            const monthsSinceJoin = (now.getFullYear() - joinDate.getFullYear()) * 12 + 
                                   (now.getMonth() - joinDate.getMonth());
            
            // Only calculate rent if tenant has been here for more than current month
            // OR if they joined this month but it's after the 5th
            const shouldCalculateRent = monthsSinceJoin > 0 || 
                                       (monthsSinceJoin === 0 && now.getDate() > 5);
            
            if (!shouldCalculateRent) {
                // New tenant - no unpaid months yet
                return [];
            }
            
            // Check current month rent (only if rent should be calculated)
            if (shouldCalculateRent) {
                const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
                const currentMonthPayment = tenant.payments?.find(p => 
                    p.date.startsWith(currentMonth) && p.type === 'rent'
                );
                
                if (!currentMonthPayment) {
                    unpaidMonths.push(currentMonth);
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
                            unpaidMonths.push(checkMonth);
                        }
                    }
                }
            }
            
            return unpaidMonths;
        }

        // Show add tenant modal
        function showAddTenantModal() {
            document.getElementById('addTenantModal').classList.remove('hidden');
        }

        // Update payment
        function updatePayment(tenantId) {
            const tenant = tenants.find(t => t.id === tenantId);
            if (!tenant) {
                customAlert('Tenant not found.', 'Error');
                return;
            }

            const paymentAmount = parseFloat(prompt('Enter payment amount:'));
            if (isNaN(paymentAmount) || paymentAmount <= 0) {
                customAlert('Please enter a valid payment amount.', 'Error');
                return;
            }

            const paymentDate = prompt('Enter payment date (YYYY-MM-DD):');
            if (!paymentDate) {
                customAlert('Please enter a valid payment date.', 'Error');
                return;
            }

            const payment = {
                date: paymentDate,
                amount: paymentAmount,
                type: 'rent'
            };

            tenant.payments.push(payment);
            localStorage.setItem('tenants', JSON.stringify(tenants));
            loadTenants();
            customAlert('Payment updated successfully!', 'Success');
        }

        // Mark as unpaid
        function markAsUnpaid(tenantId) {
            const tenant = tenants.find(t => t.id === tenantId);
            if (!tenant) {
                customAlert('Tenant not found.', 'Error');
                return;
            }

            const paymentDate = prompt('Enter payment date (YYYY-MM-DD):');
            if (!paymentDate) {
                customAlert('Please enter a valid payment date.', 'Error');
                return;
            }

            const payment = tenant.payments.find(p => p.date === paymentDate && p.type === 'rent');
            if (!payment) {
                customAlert('Payment not found.', 'Error');
                return;
            }

            tenant.payments = tenant.payments.filter(p => p !== payment);
            localStorage.setItem('tenants', JSON.stringify(tenants));
            loadTenants();
            customAlert('Payment marked as unpaid!', 'Success');
        }

        // Delete tenant
        function deleteTenant(tenantId) {
            const tenant = tenants.find(t => t.id === tenantId);
            if (!tenant) {
                customAlert('Tenant not found.', 'Error');
                return;
            }

            const confirmDelete = confirm('Are you sure you want to permanently delete this tenant?');
            if (!confirmDelete) {
                return;
            }

            // Create a deep copy of the tenant object to avoid reference issues
            const tenantCopy = JSON.parse(JSON.stringify(tenant));
            tenantCopy.deletedDate = new Date().toISOString().split('T')[0];
            
            deletedTenants.push(tenantCopy);
            tenants = tenants.filter(t => t.id !== tenantId);
            
            // Log admin activity
            logAdminActivity(tenantId, `Tenant deleted by admin`, 'tenant_deletion');
            
            // Notify tenant of deletion with specific information
            notifyTenantOfUpdate(tenant, `Your tenant profile has been deleted by admin. Tenant ID: ${tenant.id}, Name: ${tenant.name}`);
            
            localStorage.setItem('tenants', JSON.stringify(tenants));
            localStorage.setItem('deletedTenants', JSON.stringify(deletedTenants));
            loadTenants();
            customAlert('Tenant deleted successfully!', 'Success');
        }

        // Load reminders table
        function loadReminders() {
            const tbody = document.getElementById('remindersTable');
            tbody.innerHTML = '';
            
            if (reminders.length === 0) {
                tbody.innerHTML = '<tr><td colspan="4" class="px-6 py-4 text-center text-gray-500">No reminders found</td></tr>';
                return;
            }
            
            reminders.forEach(reminder => {
                const row = document.createElement('tr');
                row.className = 'hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors';
                
                row.innerHTML = `
                    <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        ${reminder.tenantId}
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        ${reminder.name}
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        ${reminder.room}
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button onclick="sendReminder('${reminder.tenantId}')" class="bg-blue-100 hover:bg-blue-200 dark:bg-blue-900/20 dark:hover:bg-blue-900/40 text-blue-700 dark:text-blue-400 px-3 py-1 rounded-full text-xs transition-colors">
                            🔔 Send Reminder
                        </button>
                        <button onclick="deleteReminder('${reminder.tenantId}')" class="bg-red-100 hover:bg-red-200 dark:bg-red-900/20 dark:hover:bg-red-900/40 text-red-700 dark:text-red-400 px-3 py-1 rounded-full text-xs transition-colors">
                            🗑️ Delete
                        </button>
                    </td>
                `;
                tbody.appendChild(row);
            });
        }

        // Load deleted tenants table
        function loadDeletedTenants() {
            const tbody = document.getElementById('deletedTenantsTable');
            tbody.innerHTML = '';
            
            if (deletedTenants.length === 0) {
                tbody.innerHTML = '<tr><td colspan="6" class="px-6 py-4 text-center text-gray-500">No deleted tenants found</td></tr>';
                return;
            }
            
            deletedTenants.forEach(tenant => {
                const row = document.createElement('tr');
                row.className = 'hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors';
                
                row.innerHTML = `
                    <td class="px-6 py-4 whitespace-nowrap">
                        <input type="checkbox" class="deleted-tenant-checkbox h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500" data-tenant-id="${tenant.id}">
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        ${tenant.id}
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        ${tenant.name}
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        ${tenant.room}
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        ${tenant.deletedDate || 'N/A'}
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <button onclick="downloadDeletedTenantReport('${tenant.id}')" class="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 mr-3">
                            📄 Download
                        </button>
                        <button onclick="restoreTenant('${tenant.id}')" class="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300 mr-3">
                            🔄 Restore
                        </button>
                        <button onclick="permanentlyDeleteTenant('${tenant.id}')" class="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300">
                            🗑️ Delete Permanently
                        </button>
                    </td>
                `;
                tbody.appendChild(row);
            });
            
            // Add event listeners for deleted tenant checkboxes
            setTimeout(() => {
                setupDeletedTenantCheckboxEventListeners();
            }, 0);
        }

        // Add event listeners for checkboxes
        function addCheckboxEventListeners() {
            // Select All checkbox
            const selectAllCheckbox = document.getElementById('selectAllCheckbox');
            const tenantCheckboxes = document.querySelectorAll('.tenant-checkbox');
            const bulkDeleteBtn = document.getElementById('bulkDeleteBtn');
            
            if (selectAllCheckbox) {
                selectAllCheckbox.addEventListener('change', function() {
                    tenantCheckboxes.forEach(checkbox => {
                        checkbox.checked = this.checked;
                    });
                    // Reset indeterminate state when user explicitly checks/unchecks select all
                    this.indeterminate = false;
                    toggleBulkDeleteButton();
                });
            }
            
            // Individual checkboxes
            tenantCheckboxes.forEach(checkbox => {
                checkbox.addEventListener('change', function() {
                    // Update select all checkbox state
                    if (selectAllCheckbox) {
                        const allChecked = Array.from(tenantCheckboxes).every(cb => cb.checked);
                        const anyChecked = Array.from(tenantCheckboxes).some(cb => cb.checked);
                        selectAllCheckbox.checked = allChecked;
                        // Set indeterminate state when some but not all checkboxes are checked
                        selectAllCheckbox.indeterminate = !allChecked && anyChecked;
                    }
                    toggleBulkDeleteButton();
                });
            });
            
            // Bulk delete button
            if (bulkDeleteBtn) {
                bulkDeleteBtn.addEventListener('click', bulkDeleteTenants);
            }
        }
        
        // Add event listeners for deleted tenant checkboxes
        function addDeletedCheckboxEventListeners() {
            // Select All checkbox for deleted tenants
            const selectAllDeletedCheckbox = document.getElementById('selectAllDeletedCheckbox');
            const deletedTenantCheckboxes = document.querySelectorAll('.deleted-tenant-checkbox');
            const bulkRestoreBtn = document.getElementById('bulkRestoreBtn');
            const bulkPermanentDeleteBtn = document.getElementById('bulkPermanentDeleteBtn');
            
            if (selectAllDeletedCheckbox) {
                selectAllDeletedCheckbox.addEventListener('change', function() {
                    deletedTenantCheckboxes.forEach(checkbox => {
                        checkbox.checked = this.checked;
                    });
                    // Reset indeterminate state when user explicitly checks/unchecks select all
                    this.indeterminate = false;
                    toggleBulkDeletedButtons();
                });
            }
            
            // Individual checkboxes for deleted tenants
            deletedTenantCheckboxes.forEach(checkbox => {
                checkbox.addEventListener('change', function() {
                    // Update select all checkbox state
                    if (selectAllDeletedCheckbox) {
                        const allChecked = Array.from(deletedTenantCheckboxes).every(cb => cb.checked);
                        const anyChecked = Array.from(deletedTenantCheckboxes).some(cb => cb.checked);
                        selectAllDeletedCheckbox.checked = allChecked;
                        // Set indeterminate state when some but not all checkboxes are checked
                        selectAllDeletedCheckbox.indeterminate = !allChecked && anyChecked;
                    }
                    toggleBulkDeletedButtons();
                });
            });
            
            // Bulk restore button
            if (bulkRestoreBtn) {
                bulkRestoreBtn.addEventListener('click', bulkRestoreTenants);
            }
            
            // Bulk permanent delete button
            if (bulkPermanentDeleteBtn) {
                bulkPermanentDeleteBtn.addEventListener('click', bulkPermanentlyDeleteTenants);
            }
        }
        
        // Handle select all for active tenants
        function selectAllTenants() {
            const selectAllCheckbox = document.getElementById('selectAllCheckbox');
            const tenantCheckboxes = document.querySelectorAll('.tenant-checkbox');
            
            if (selectAllCheckbox) {
                tenantCheckboxes.forEach(checkbox => {
                    checkbox.checked = selectAllCheckbox.checked;
                });
                toggleBulkDeleteButton();
            }
        }
        
        // Handle select all for deleted tenants
        function selectAllDeletedTenants() {
            const selectAllDeletedCheckbox = document.getElementById('selectAllDeletedCheckbox');
            const deletedTenantCheckboxes = document.querySelectorAll('.deleted-tenant-checkbox');
            
            if (selectAllDeletedCheckbox) {
                deletedTenantCheckboxes.forEach(checkbox => {
                    checkbox.checked = selectAllDeletedCheckbox.checked;
                });
                toggleBulkDeletedButtons();
            }
        }
        
        // Toggle bulk delete button visibility
        function toggleBulkDeleteButton() {
            const tenantCheckboxes = document.querySelectorAll('.tenant-checkbox');
            const bulkDeleteBtn = document.getElementById('bulkDeleteBtn');
            
            if (bulkDeleteBtn) {
                const anyChecked = Array.from(tenantCheckboxes).some(cb => cb.checked);
                bulkDeleteBtn.classList.toggle('hidden', !anyChecked);
            }
        }
        
        // Toggle bulk buttons visibility for deleted tenants
        function toggleBulkDeletedButtons() {
            const deletedTenantCheckboxes = document.querySelectorAll('.deleted-tenant-checkbox');
            const bulkRestoreBtn = document.getElementById('bulkRestoreBtn');
            const bulkPermanentDeleteBtn = document.getElementById('bulkPermanentDeleteBtn');
            
            if (bulkRestoreBtn && bulkPermanentDeleteBtn) {
                const anyChecked = Array.from(deletedTenantCheckboxes).some(cb => cb.checked);
                bulkRestoreBtn.classList.toggle('hidden', !anyChecked);
                bulkPermanentDeleteBtn.classList.toggle('hidden', !anyChecked);
            }
        }
        
        // Bulk delete tenants
        function bulkDeleteTenants() {
            const tenantCheckboxes = document.querySelectorAll('.tenant-checkbox:checked');
            const tenantIds = Array.from(tenantCheckboxes).map(cb => cb.dataset.tenantId);
            
            if (tenantIds.length === 0) {
                customAlert('Please select at least one tenant to delete.', 'No Tenants Selected');
                return;
            }
            
            customConfirm(`Are you sure you want to delete ${tenantIds.length} tenant(s)? This will move the tenant(s) to the deleted list.`, 'Confirm Bulk Delete', function() {
                tenantIds.forEach(tenantId => {
                    const tenantIndex = tenants.findIndex(t => t.id === tenantId);
                    if (tenantIndex !== -1) {
                        const tenant = tenants[tenantIndex];
                        
                        // Add deletedDate property
                        tenant.deletedDate = new Date().toISOString();
                        
                        // Move tenant to deleted tenants
                        deletedTenants.push(tenant);
                        tenants.splice(tenantIndex, 1);
                        
                        // Notify tenant of deletion with specific information
                        notifyTenantOfUpdate(tenant, `Your tenant profile has been deleted by admin. Tenant ID: ${tenant.id}, Name: ${tenant.name}`);
                    }
                });
                
                // Save to localStorage
                localStorage.setItem('tenants', JSON.stringify(tenants));
                localStorage.setItem('deletedTenants', JSON.stringify(deletedTenants));
                
                // Reload sections
                loadDeletedTenants();
                loadTenants();
                
                customAlert(`${tenantIds.length} tenant(s) deleted successfully!`, 'Success');
                
                // Reset select all checkbox
                const selectAllCheckbox = document.getElementById('selectAllCheckbox');
                if (selectAllCheckbox) {
                    selectAllCheckbox.checked = false;
                    selectAllCheckbox.indeterminate = false;
                }
                
                toggleBulkDeleteButton();
            });
        }
        
        // Bulk restore tenants
        function bulkRestoreTenants() {
            const deletedTenantCheckboxes = document.querySelectorAll('.deleted-tenant-checkbox:checked');
            const tenantIds = Array.from(deletedTenantCheckboxes).map(cb => cb.dataset.tenantId);
            
            if (tenantIds.length === 0) {
                customAlert('Please select at least one tenant to restore.', 'No Tenants Selected');
                return;
            }
            
            customConfirm(`Are you sure you want to restore ${tenantIds.length} tenant(s)?`, 'Confirm Bulk Restore', function() {
                tenantIds.forEach(tenantId => {
                    const tenantIndex = deletedTenants.findIndex(t => t.id === tenantId);
                    if (tenantIndex !== -1) {
                        const tenant = deletedTenants[tenantIndex];
                        
                        // Remove deletedDate property
                        delete tenant.deletedDate;
                        
                        // Move tenant back to active tenants
                        tenants.push(tenant);
                        deletedTenants.splice(tenantIndex, 1);
                        
                        // Notify tenant of restoration with specific information
                        notifyTenantOfUpdate(tenant, `Your tenant profile has been restored by admin. Tenant ID: ${tenant.id}, Name: ${tenant.name}`);
                    }
                });
                
                // Save to localStorage
                localStorage.setItem('tenants', JSON.stringify(tenants));
                localStorage.setItem('deletedTenants', JSON.stringify(deletedTenants));
                
                // Reload sections
                loadDeletedTenants();
                loadTenants();
                
                customAlert(`${tenantIds.length} tenant(s) restored successfully!`, 'Success');
                
                // Reset select all checkbox
                const selectAllDeletedCheckbox = document.getElementById('selectAllDeletedCheckbox');
                if (selectAllDeletedCheckbox) {
                    selectAllDeletedCheckbox.checked = false;
                    selectAllDeletedCheckbox.indeterminate = false;
                }
                
                toggleBulkDeletedButtons();
            });
        }
        
        // Bulk permanently delete tenants
        function bulkPermanentlyDeleteTenants() {
            const deletedTenantCheckboxes = document.querySelectorAll('.deleted-tenant-checkbox:checked');
            const tenantIds = Array.from(deletedTenantCheckboxes).map(cb => cb.dataset.tenantId);
            
            if (tenantIds.length === 0) {
                customAlert('Please select at least one tenant to permanently delete.', 'No Tenants Selected');
                return;
            }
            
            customConfirm(`Are you sure you want to permanently delete ${tenantIds.length} tenant(s)? This action cannot be undone.`, 'Confirm Bulk Permanent Delete', function() {
                tenantIds.forEach(tenantId => {
                    const tenant = deletedTenants.find(t => t.id === tenantId);
                    deletedTenants = deletedTenants.filter(t => t.id !== tenantId);
                    
                    // Log admin activity
                    logAdminActivity(tenantId, `Tenant permanently deleted by admin`, 'tenant_permanent_deletion');
                    
                    // Notify tenant of permanent deletion if tenant exists
                    if (tenant) {
                        notifyTenantOfUpdate(tenant, `Your tenant profile has been permanently deleted by admin. Tenant ID: ${tenant.id}, Name: ${tenant.name}`);
                    }
                });
                
                localStorage.setItem('deletedTenants', JSON.stringify(deletedTenants));
                loadDeletedTenants();
                customAlert(`${tenantIds.length} tenant(s) permanently deleted!`, 'Success');
                
                // Reset select all checkbox
                const selectAllDeletedCheckbox = document.getElementById('selectAllDeletedCheckbox');
                if (selectAllDeletedCheckbox) {
                    selectAllDeletedCheckbox.checked = false;
                    selectAllDeletedCheckbox.indeterminate = false;
                }
                
                toggleBulkDeletedButtons();
            });
        }

        // Restore deleted tenant
        function restoreTenant(tenantId) {
            customConfirm('Are you sure you want to restore this tenant? This will move the tenant back to the active tenants list.', 'Confirm Restore Tenant', function() {
                const tenantIndex = deletedTenants.findIndex(t => t.id === tenantId);
                if (tenantIndex !== -1) {
                    const tenant = deletedTenants[tenantIndex];
                    
                    // Remove deletedDate property
                    delete tenant.deletedDate;
                    
                    // Move tenant back to active tenants
                    tenants.push(tenant);
                    deletedTenants.splice(tenantIndex, 1);
                    
                    // Notify tenant of restoration with specific information
                    notifyTenantOfUpdate(tenant, `Your tenant profile has been restored by admin. Tenant ID: ${tenant.id}, Name: ${tenant.name}`);
                    
                    // Save to localStorage
                    localStorage.setItem('tenants', JSON.stringify(tenants));
                    localStorage.setItem('deletedTenants', JSON.stringify(deletedTenants));
                    
                    // Reload sections to update UI
                    loadDeletedTenants();
                    loadTenants();
                    
                    // Also refresh the tenant count and reports
                    updateReportsData();
                    
                    customAlert('Tenant restored successfully!', 'Success');
                }
            });
        }

        // Permanently delete tenant
        function permanentlyDeleteTenant(tenantId) {
            customConfirm('Are you sure you want to permanently delete this tenant? This action cannot be undone.', 'Confirm Permanent Deletion', function() {
                const tenantIndex = deletedTenants.findIndex(t => t.id === tenantId);
                if (tenantIndex !== -1) {
                    deletedTenants.splice(tenantIndex, 1);
                    
                    // Save to localStorage
                    localStorage.setItem('deletedTenants', JSON.stringify(deletedTenants));
                    
                    // Reload sections
                    loadDeletedTenants();
                    
                    customAlert('Tenant permanently deleted successfully!', 'Success');
                }
            });
        }

        // Add event listeners for tenant checkboxes
        // Notify tenant of update
        function addCheckboxEventListeners() {
            const checkboxes = document.querySelectorAll('.tenant-checkbox');
            checkboxes.forEach(checkbox => {
                checkbox.addEventListener('change', function() {
                    const tenantId = this.getAttribute('data-tenant-id');
                    const tenantIndex = tenants.findIndex(t => t.id === tenantId);
                    if (tenantIndex !== -1) {
                        tenants[tenantIndex].selected = this.checked;
                    }
                    toggleBulkDeleteButton(); // Add this line to show/hide bulk delete button
                });
            });
        }

        // Add event listeners for checkboxes
        // Removed duplicate addCheckboxEventListeners function
        
        // Add event listeners for deleted tenant checkboxes
        // Removed duplicate addDeletedCheckboxEventListeners function

        // Notify tenant of update
        // Removed duplicate addCheckboxEventListeners function that was here
        function notifyTenantOfUpdate(tenant, message) {
            customAlert(`Tenant ${tenant.name} (${tenant.id}): ${message}`, 'Notification');
        }

        // Custom alert function
        function customAlert(message, title) {
            alert(`${title}: ${message}`);
        }

        // Custom confirm function
        function customConfirm(message, title, callback) {
            if (confirm(`${title}: ${message}`)) {
                callback();
            }
        }

        // Initialize the application
        function init() {
            loadTenants();
            loadDeletedTenants();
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

        // Calculate total due for a tenant
        function calculateTotalDue(tenant) {
            let totalDue = 0;

            // Add rent
            if (tenant.rent) {
                const rentDue = tenant.rentDue || 0;
                totalDue += rentDue;

                // Add late fees
                if (tenant.lateFee) {
                    const lateFeeDue = tenant.lateFeeDue || 0;
                    totalDue += lateFeeDue;
                }

                // Add monthly payments
                if (tenant.monthlyPayments) {
                    for (let month in tenant.monthlyPayments) {
                        const monthPayment = tenant.monthlyPayments[month];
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
                securityDeposit: parseInt(document.getElementById('securityDeposit').value) || 0,
                phone: document.getElementById('phoneNumber').value,
                joinDate: new Date().toISOString().split('T')[0],
                payments: [],
                otherBills: [],
                documents: []
            };
            
            // Handle document uploads
            const fileInput = document.getElementById('tenantDocuments');
            if (fileInput.files.length > 0) {
                // For document uploads, we need to wait for the async operation to complete
                handleDocumentUploads(tenant, fileInput.files, function() {
                    // This callback is called after all documents are processed and saved
                    tenants.push(tenant);
                    localStorage.setItem('tenants', JSON.stringify(tenants));
                    
                    customAlert(`Tenant added successfully!\nTenant ID: ${tenant.id}\nPlease share this ID with the tenant for login.`, 'Success');
                    
                    closeAddTenantModal();
                    loadTenants();
                });
            } else {
                // No documents to upload, save immediately
                tenants.push(tenant);
                localStorage.setItem('tenants', JSON.stringify(tenants));
                
                customAlert(`Tenant added successfully!\nTenant ID: ${tenant.id}\nPlease share this ID with the tenant for login.`, 'Success');
                
                closeAddTenantModal();
                loadTenants();
            }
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
            if (!tenant) {
                customAlert('Tenant not found.', 'Error');
                return;
            }
            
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
            logAdminActivity(tenant.id, `Payment of Rs ${amount} recorded for ${paymentType}`, 'payment');
            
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
            
            customAlert('Payment updated successfully!', 'Success');
            closePaymentModal();
            loadTenants(); // This will refresh the tenant table with updated status
        }
    
    if (!localStorage.getItem('tenants')) {
        fetch('tenants.json')
        .then(response => response.json())
        .then(data => {
            if (data && data.length > 0) {
                const sampleTenant1 = data[0];
                const sampleTenant2 = data[1];
                const sampleTenant3 = data[2];
                tenants.push(sampleTenant1, sampleTenant2, sampleTenant3);
                localStorage.setItem('tenants', JSON.stringify(tenants));
            }
        });
    }

    // Edit tenant
        function editTenant(tenantId) {
            const tenant = tenants.find(t => t.id === tenantId);
            if (!tenant) {
                customAlert('Tenant not found.', 'Error');
                return;
            }
            
            currentTenantId = tenantId;
            
            // Populate form with current data
            document.getElementById('editTenantName').value = tenant.name;
            document.getElementById('editRoomNumber').value = tenant.room;
            document.getElementById('editMonthlyRent').value = tenant.rent;
            document.getElementById('editSecurityDeposit').value = tenant.securityDeposit || 0;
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
                        <div class="ml-auto flex space-x-2">
                            <button onclick="downloadTenantProfileReport('${tenant.id}')" class="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors">
                                📄 Download Report
                            </button>
                            <button onclick="openEditFromProfile('${tenant.id}')" class="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
                                ✏️ Edit Profile
                            </button>
                        </div>
                    </div>
                    
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                        <div class="bg-gray-50 dark:bg-gray-600 rounded-lg p-4">
                            <h3 class="font-medium text-gray-900 dark:text-white mb-2">Personal Information</h3>
                            <div class="space-y-2">
                                <p class="text-sm"><span class="font-medium">Phone:</span> ${tenant.phone || 'N/A'}</p>
                                <p class="text-sm"><span class="font-medium">Room:</span> ${tenant.room}</p>
                                <p class="text-sm"><span class="font-medium">Join Date:</span> ${tenant.joinDate}</p>
                                ${tenant.securityDeposit ? `<p class="text-sm"><span class="font-medium">Security Deposit:</span> ₹${tenant.securityDeposit}</p>` : ''}
                            </div>
                        </div>
                        
                        <div class="bg-gray-50 dark:bg-gray-600 rounded-lg p-4">
                            <h3 class="font-medium text-gray-900 dark:text-white mb-2">Financial Information</h3>
                            <div class="space-y-2">
                                <p class="text-sm"><span class="font-medium">Monthly Rent:</span> ₹${tenant.rent}</p>
                                ${tenant.securityDeposit ? `<p class="text-sm"><span class="font-medium">Security Deposit:</span> ₹${tenant.securityDeposit}</p>` : ''}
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
                    
                    <div class="bg-gray-50 dark:bg-gray-600 rounded-lg p-4 mt-6">
                        <div class="flex justify-between items-center mb-3">
                            <h3 class="font-medium text-gray-900 dark:text-white">Uploaded Documents</h3>
                            <button onclick="openDocumentUploadModal('${tenant.id}')" class="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 transition-colors">
                                📤 Upload Document
                            </button>
                        </div>
                        ${tenant.documents && tenant.documents.length > 0 ? 
                            `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                ${tenant.documents.map(doc => `
                                    <div class="border border-gray-200 dark:border-gray-500 rounded-lg p-3">
                                        <div class="flex justify-between items-start">
                                            <div>
                                                <p class="text-sm font-medium text-gray-900 dark:text-white">${doc.name}</p>
                                                <p class="text-xs text-gray-600 dark:text-gray-300">${doc.type} • ${new Date(doc.uploadDate).toLocaleDateString()}</p>
                                            </div>
                                            <div class="flex space-x-1">
                                                ${doc.type.startsWith('image/') ? 
                                                    `<button onclick="viewDocument('${doc.data}')" class="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300">
                                                        👁️
                                                    </button>` : 
                                                    `<a href="${doc.data}" target="_blank" class="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300">
                                                        👁️
                                                    </a>`}
                                                <button onclick="deleteDocument('${tenant.id}', ${doc.id})" class="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300">
                                                    🗑️
                                                </button>
                                            </div>
                                        </div>
                                        ${doc.type.startsWith('image/') ? 
                                            `<img src="${doc.data}" alt="${doc.name}" class="mt-2 max-h-32 object-contain rounded">` : ''}
                                    </div>
                                `).join('')}
                            </div>` : 
                            `<p class="text-gray-600 dark:text-gray-300 text-center py-4">No documents uploaded</p>`}
                    </div>
                </div>
            `;
            
            document.getElementById('tenantProfileModal').classList.remove('hidden');
        }

        // Open document upload modal
        function openDocumentUploadModal(tenantId) {
            const tenant = tenants.find(t => t.id === tenantId);
            if (!tenant) return;
            
            currentTenantId = tenantId;
            
            // Create a simple modal for document upload
            const modal = document.createElement('div');
            modal.id = 'documentUploadModal';
            modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
            modal.innerHTML = `
                <div class="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-xl w-full max-w-md">
                    <div class="flex justify-between items-center mb-4">
                        <h3 class="text-lg font-semibold text-gray-900 dark:text-white">Upload Document</h3>
                        <button type="button" onclick="closeDocumentUploadModal()" class="text-gray-400 hover:text-gray-600 dark:text-gray-300 dark:hover:text-gray-100">
                            <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                    <div class="mb-4">
                        <label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Select Document</label>
                        <input type="file" id="documentUploadInput" multiple accept="image/*,.pdf,.doc,.docx" class="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600">
                    </div>
                    <div class="flex justify-end space-x-3">
                        <button type="button" onclick="closeDocumentUploadModal()" class="px-4 py-2 text-gray-600 hover:text-gray-800 dark:text-gray-300 dark:hover:text-gray-100">
                            Cancel
                        </button>
                        <button type="button" onclick="uploadDocuments()" class="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
                            Upload
                        </button>
                    </div>
                </div>
            `;
            
            document.body.appendChild(modal);
        }

        // Close document upload modal
        function closeDocumentUploadModal() {
            const modal = document.getElementById('documentUploadModal');
            if (modal) {
                modal.remove();
            }
        }

        // Upload documents
        function uploadDocuments() {
            const tenant = tenants.find(t => t.id === currentTenantId);
            if (!tenant) return;
            
            const fileInput = document.getElementById('documentUploadInput');
            if (fileInput.files.length > 0) {
                // For document uploads, we need to wait for the async operation to complete
                handleDocumentUploads(tenant, fileInput.files, function() {
                    // This callback is called after all documents are processed and saved
                    
                    // Notify tenant of document upload
                    notifyTenantOfUpdate(tenant, `${fileInput.files.length} document(s) uploaded by admin`);
                    
                    // Refresh the tenant profile
                    closeDocumentUploadModal();
                    showTenantProfile(currentTenantId);
                });
            } else {
                customAlert('Please select at least one document to upload.', 'No Document Selected');
            }
        }

        // View document
        function viewDocument(dataUrl) {
            // Create a modal to view the document
            const modal = document.createElement('div');
            modal.id = 'documentViewModal';
            modal.className = 'fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50';
            modal.innerHTML = `
                <div class="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-xl max-w-4xl max-h-[90vh] overflow-auto">
                    <div class="flex justify-between items-center mb-4">
                        <h3 class="text-lg font-semibold text-gray-900 dark:text-white">Document Preview</h3>
                        <button type="button" onclick="closeDocumentViewModal()" class="text-gray-400 hover:text-gray-600 dark:text-gray-300 dark:hover:text-gray-100">
                            <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                    <div class="flex justify-center">
                        <img src="${dataUrl}" alt="Document" class="max-w-full max-h-[80vh] object-contain">
                    </div>
                </div>
            `;
            
            document.body.appendChild(modal);
        }

        // Close document view modal
        function closeDocumentViewModal() {
            const modal = document.getElementById('documentViewModal');
            if (modal) {
                modal.remove();
            }
        }

        // Delete document
        function deleteDocument(tenantId, documentId) {
            customConfirm('Are you sure you want to delete this document?', 'Confirm Delete Document', function() {
                const tenant = tenants.find(t => t.id === tenantId);
                if (!tenant) return;
                
                const document = tenant.documents.find(d => d.id === documentId);
                if (document) {
                    tenant.documents = tenant.documents.filter(d => d.id !== documentId);
                    localStorage.setItem('tenants', JSON.stringify(tenants));
                    
                    // Notify tenant of document deletion
                    notifyTenantOfUpdate(tenant, `Document "${document.name}" deleted by admin`);
                    
                    // Refresh the tenant profile
                    showTenantProfile(tenantId);
                    
                    customAlert('Document deleted successfully!', 'Success');
                }
            });
        }

        // Open edit tenant modal from profile
        function openEditFromProfile(tenantId) {
            const tenant = tenants.find(t => t.id === tenantId);
            if (!tenant) return;
            
            currentTenantId = tenantId;
            
            // Populate the edit form with tenant data
            document.getElementById('editTenantName').value = tenant.name;
            document.getElementById('editRoomNumber').value = tenant.room;
            document.getElementById('editMonthlyRent').value = tenant.rent;
            document.getElementById('editSecurityDeposit').value = tenant.securityDeposit || '';
            document.getElementById('editPhoneNumber').value = tenant.phone || '';
            
            // Clear document input
            document.getElementById('editTenantDocuments').value = '';
            
            // Close profile modal and open edit modal
            closeTenantProfileModal();
            document.getElementById('editTenantModal').classList.remove('hidden');
        }

        // Notify tenant of profile update
        function notifyTenantOfUpdate(tenant, changes) {
            // In a real application, this would send an SMS or email
            // For now, we'll just add it to the tenant's notification history
            if (!tenant.notifications) {
                tenant.notifications = [];
            }
            
            const notification = {
                id: Date.now(),
                message: `Your profile has been updated by admin. Changes: ${changes}`,
                date: new Date().toISOString().split('T')[0],
                time: new Date().toLocaleTimeString(),
                read: false
            };
            
            tenant.notifications.push(notification);
            
            // Also add to admin activity log
            logAdminActivity(tenant.id, `Profile updated: ${changes}`, 'profile_update');
        }

        // Close Tenant Profile Modal
        function closeTenantProfileModal() {
            document.getElementById('tenantProfileModal').classList.add('hidden');
        }
        
        // Download tenant profile report
        function downloadTenantProfileReport(tenantId) {
            const tenant = tenants.find(t => t.id === tenantId) || deletedTenants.find(t => t.id === tenantId);
            if (!tenant) {
                customAlert('Tenant not found.', 'Error');
                return;
            }
            
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            
            // Header
            doc.setFontSize(22);
            doc.setFont(undefined, 'bold');
            doc.text('TENANT PROFILE REPORT', 20, 20);
            
            doc.setFontSize(12);
            doc.setFont(undefined, 'normal');
            doc.text(`Generated on: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`, 20, 30);
            
            // Tenant Information Section
            let y = 45;
            doc.setFontSize(16);
            doc.setFont(undefined, 'bold');
            doc.text(`Tenant: ${tenant.name} (${tenant.id})`, 20, y);
            doc.setFont(undefined, 'normal');
            y += 10;
            
            doc.setFillColor(240, 240, 240);
            doc.rect(15, y, 180, 40, 'F');
            
            doc.setFontSize(12);
            doc.text(`Name: ${tenant.name}`, 20, y + 8);
            doc.text(`ID: ${tenant.id}`, 20, y + 16);
            doc.text(`Room: ${tenant.room}`, 20, y + 24);
            doc.text(`Phone: ${tenant.phone || 'N/A'}`, 20, y + 32);
            
            doc.text(`Monthly Rent: Rs ${tenant.rent.toLocaleString()}`, 120, y + 8);
            doc.text(`Join Date: ${tenant