// ============================================
// DATA & STATE MANAGEMENT
// ============================================

let tasks = [];
let currentFilter = 'semua';

// ============================================
// INITIALIZATION
// ============================================

function init() {
    console.log('App starting...');
    loadTasksFromStorage();
    setupEventListeners();
    setDefaultDate();
    renderTasks();
    updateStats();
    console.log('App initialized!');
}

// ============================================
// EVENT LISTENERS
// ============================================

function setupEventListeners() {
    const taskInput = document.getElementById('taskInput');
    const taskDate = document.getElementById('taskDate');
    const addTaskBtn = document.getElementById('addTaskBtn');
    const filterButtons = document.querySelectorAll('.filter-btn');
    
    // Tombol tambah
    addTaskBtn.addEventListener('click', handleAddTask);
    
    // Enter key di input
    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleAddTask();
        }
    });
    
    // Filter buttons
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const filter = btn.dataset.filter;
            handleFilter(filter, btn);
        });
    });
    
    // Event delegation untuk task actions
    document.addEventListener('click', (e) => {
        // Toggle checkbox
        if (e.target.classList.contains('task-checkbox')) {
            const id = parseInt(e.target.dataset.id);
            if (!isNaN(id)) {
                toggleTask(id);
            }
            return;
        }
        
        // Edit button
        if (e.target.closest('.btn-edit')) {
            const btn = e.target.closest('.btn-edit');
            const id = parseInt(btn.dataset.id);
            if (!isNaN(id)) {
                editTask(id);
            }
            return;
        }
        
        // Delete button
        if (e.target.closest('.btn-delete')) {
            const btn = e.target.closest('.btn-delete');
            const id = parseInt(btn.dataset.id);
            if (!isNaN(id)) {
                deleteTask(id);
            }
            return;
        }
    });
}

// ============================================
// TASK OPERATIONS
// ============================================

function handleAddTask() {
    const taskInput = document.getElementById('taskInput');
    const taskDate = document.getElementById('taskDate');
    
    const taskText = taskInput.value.trim();
    const selectedDate = taskDate.value;
    
    console.log('Adding task:', taskText, selectedDate);
    
    // Validasi input kosong
    if (taskText === '') {
        showNotification('Tugas tidak boleh kosong! 📝', 'warning');
        taskInput.focus();
        return;
    }
    
    // Validasi tanggal
    if (!selectedDate) {
        showNotification('Pilih tanggal dulu ya! 📅', 'warning');
        taskDate.focus();
        return;
    }
    
    // Buat task baru
    const newTask = {
        id: Date.now(),
        text: taskText,
        completed: false,
        dueDate: selectedDate + 'T00:00:00.000Z',
        createdAt: new Date().toISOString()
    };
    
    console.log('New task created:', newTask);
    
    // Tambahkan ke array
    tasks.unshift(newTask);
    
    // Simpan ke localStorage
    saveTasksToStorage();
    
    // Update UI
    renderTasks();
    updateStats();
    
    // Reset input
    taskInput.value = '';
    setDefaultDate();
    taskInput.focus();
    
    // Notifikasi
    showNotification('Tugas berhasil ditambahkan! ✨', 'success');
}

function toggleTask(id) {
    console.log('Toggling task:', id);
    
    // Cari task dan toggle completed
    tasks = tasks.map(task => 
        task.id === id ? { ...task, completed: !task.completed } : task
    );
    
    // Simpan dan update
    saveTasksToStorage();
    renderTasks();
    updateStats();
    
    // Notifikasi
    const task = tasks.find(t => t.id === id);
    if (task && task.completed) {
        showNotification('Tugas selesai! 🎉', 'success');
    }
}

function deleteTask(id) {
    console.log('Deleting task:', id);
    
    if (!confirm('Yakin mau hapus tugas ini?')) {
        return;
    }
    
    // Hapus task dari array
    tasks = tasks.filter(task => task.id !== id);
    
    // Simpan dan update
    saveTasksToStorage();
    renderTasks();
    updateStats();
    
    showNotification('Tugas berhasil dihapus! 🗑️', 'info');
}

function editTask(id) {
    console.log('Editing task:', id);
    
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    
    const newText = prompt('Edit tugas:', task.text);
    
    // Validasi input
    if (newText === null) return; // User cancel
    if (newText.trim() === '') {
        showNotification('Tugas tidak boleh kosong! 📝', 'warning');
        return;
    }
    
    // Update task
    tasks = tasks.map(t => 
        t.id === id ? { ...t, text: newText.trim() } : t
    );
    
    // Simpan dan update
    saveTasksToStorage();
    renderTasks();
    
    showNotification('Tugas berhasil diupdate! ✏️', 'success');
}

// ============================================
// FILTER OPERATIONS
// ============================================

function handleFilter(filter, buttonElement) {
    console.log('Filtering:', filter);
    
    currentFilter = filter;
    
    // Update active button
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(btn => btn.classList.remove('active'));
    buttonElement.classList.add('active');
    
    // Render dengan filter baru
    renderTasks();
}

function getFilteredTasks() {
    switch(currentFilter) {
        case 'aktif':
            return tasks.filter(task => !task.completed);
        case 'selesai':
            return tasks.filter(task => task.completed);
        default:
            return tasks;
    }
}

// ============================================
// RENDER FUNCTIONS
// ============================================

function renderTasks() {
    const tasksList = document.getElementById('tasksList');
    const emptyState = document.getElementById('emptyState');
    const filteredTasks = getFilteredTasks();
    
    console.log('Rendering tasks:', filteredTasks.length);
    
    // Tampilkan empty state jika tidak ada task
    if (filteredTasks.length === 0) {
        tasksList.style.display = 'none';
        emptyState.classList.add('show');
        updateEmptyStateMessage();
        return;
    }
    
    // Tampilkan task list
    tasksList.style.display = 'flex';
    emptyState.classList.remove('show');
    
    // Kelompokkan task berdasarkan tanggal
    const groupedTasks = groupTasksByDate(filteredTasks);
    
    // Render dengan grup tanggal
    tasksList.innerHTML = Object.keys(groupedTasks).map(dateKey => {
        const tasksForDate = groupedTasks[dateKey];
        const dateLabel = getDateLabel(dateKey);
        
        return `
            <div class="date-group">
                <div class="date-header">
                    <span class="date-icon">📅</span>
                    <span class="date-text">${dateLabel}</span>
                    <span class="date-count">${tasksForDate.length} tugas</span>
                </div>
                <div class="date-tasks">
                    ${tasksForDate.map(task => createTaskHTML(task)).join('')}
                </div>
            </div>
        `;
    }).join('');
}

function createTaskHTML(task) {
    return `
        <div class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
            <div class="task-checkbox ${task.completed ? 'checked' : ''}" 
                 data-id="${task.id}">
            </div>
            <div class="task-text">${escapeHtml(task.text)}</div>
            <div class="task-actions">
                <button class="btn-icon btn-edit" data-id="${task.id}" title="Edit">
                    ✏️
                </button>
                <button class="btn-icon btn-delete" data-id="${task.id}" title="Hapus">
                    🗑️
                </button>
            </div>
        </div>
    `;
}

function groupTasksByDate(tasks) {
    const grouped = {};
    
    tasks.forEach(task => {
        // Gunakan dueDate untuk grouping
        const dateKey = task.dueDate.split('T')[0]; // YYYY-MM-DD
        
        if (!grouped[dateKey]) {
            grouped[dateKey] = [];
        }
        grouped[dateKey].push(task);
    });
    
    // Sort tanggal dari yang paling dekat
    const sortedGrouped = {};
    Object.keys(grouped)
        .sort((a, b) => new Date(a) - new Date(b))
        .forEach(key => {
            sortedGrouped[key] = grouped[key];
        });
    
    return sortedGrouped;
}

function getDateLabel(dateKey) {
    const taskDate = new Date(dateKey);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const taskDateOnly = new Date(taskDate);
    taskDateOnly.setHours(0, 0, 0, 0);
    
    // Cek apakah hari ini
    if (taskDateOnly.getTime() === today.getTime()) {
        return `Hari ini - ${formatDate(taskDate)}`;
    }
    
    // Cek apakah besok
    if (taskDateOnly.getTime() === tomorrow.getTime()) {
        return `Besok - ${formatDate(taskDate)}`;
    }
    
    // Cek apakah kemarin
    if (taskDateOnly.getTime() === yesterday.getTime()) {
        return `Kemarin - ${formatDate(taskDate)}`;
    }
    
    // Cek apakah minggu ini atau minggu depan
    const daysDiff = Math.floor((taskDateOnly - today) / (1000 * 60 * 60 * 24));
    if (daysDiff > 1 && daysDiff < 7) {
        const dayName = getDayName(taskDate);
        return `${dayName} - ${formatDate(taskDate)}`;
    }
    
    // Cek apakah sudah lewat
    if (taskDateOnly < today) {
        return `⚠️ Telat - ${formatDate(taskDate)}`;
    }
    
    // Tanggal biasa
    return formatDate(taskDate);
}

function formatDate(date) {
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 
                    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    
    const dayName = days[date.getDay()];
    const day = date.getDate();
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    
    return `${dayName}, ${day} ${month} ${year}`;
}

function getDayName(date) {
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    return days[date.getDay()];
}

function updateEmptyStateMessage() {
    const emptyState = document.getElementById('emptyState');
    const emptyIcon = emptyState.querySelector('.empty-icon');
    const emptyText = emptyState.querySelector('p:first-of-type');
    const emptySubtitle = emptyState.querySelector('.empty-subtitle');
    
    switch(currentFilter) {
        case 'aktif':
            emptyIcon.textContent = '🎉';
            emptyText.textContent = 'Semua tugas sudah selesai!';
            emptySubtitle.textContent = 'Keren, semua tugas aktif sudah diselesaikan';
            break;
        case 'selesai':
            emptyIcon.textContent = '📋';
            emptyText.textContent = 'Belum ada tugas yang selesai';
            emptySubtitle.textContent = 'Yuk selesaikan tugas-tugasmu';
            break;
        default:
            emptyIcon.textContent = '📝';
            emptyText.textContent = 'Belum ada tugas nih!';
            emptySubtitle.textContent = 'Yuk tambah tugas pertamamu';
    }
}

// ============================================
// STATISTICS
// ============================================

function updateStats() {
    const totalTasksEl = document.getElementById('totalTasks');
    const completedTasksEl = document.getElementById('completedTasks');
    const activeTasksEl = document.getElementById('activeTasks');
    
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const active = total - completed;
    
    // Update langsung
    totalTasksEl.textContent = total;
    completedTasksEl.textContent = completed;
    activeTasksEl.textContent = active;
}

// ============================================
// STORAGE OPERATIONS
// ============================================

function saveTasksToStorage() {
    try {
        localStorage.setItem('tasks', JSON.stringify(tasks));
        console.log('Tasks saved:', tasks.length);
    } catch (e) {
        console.error('Error saving to localStorage:', e);
        showNotification('Gagal menyimpan data! 😞', 'error');
    }
}

function loadTasksFromStorage() {
    try {
        const savedTasks = localStorage.getItem('tasks');
        if (savedTasks) {
            tasks = JSON.parse(savedTasks);
            
            // Migrasi task lama yang belum punya dueDate
            tasks = tasks.map(task => {
                if (!task.dueDate) {
                    return {
                        ...task,
                        dueDate: task.createdAt
                    };
                }
                return task;
            });
            
            console.log('Tasks loaded:', tasks.length);
        }
    } catch (e) {
        console.error('Error loading from localStorage:', e);
        tasks = [];
    }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

function setDefaultDate() {
    const taskDate = document.getElementById('taskDate');
    if (taskDate) {
        const today = new Date();
        const dateString = today.toISOString().split('T')[0];
        taskDate.value = dateString;
        console.log('Default date set:', dateString);
    }
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 2000);
}

// ============================================
// START APPLICATION
// ============================================

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}