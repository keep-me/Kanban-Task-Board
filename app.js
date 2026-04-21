// 数据结构
let boards = [];
let currentBoardId = null;

// 模态框状态
let currentModal = null;
let editingItem = null;

// DOM 元素
const boardSelect = document.getElementById('boardSelect');
const createBoardBtn = document.getElementById('createBoardBtn');
const editBoardBtn = document.getElementById('editBoardBtn');
const deleteBoardBtn = document.getElementById('deleteBoardBtn');
const addListBtn = document.getElementById('addListBtn');
const boardsContainer = document.querySelector('.boards-container');

// 模态框元素
const boardModal = document.getElementById('boardModal');
const listModal = document.getElementById('listModal');
const cardModal = document.getElementById('cardModal');

const boardModalTitle = document.getElementById('boardModalTitle');
const boardNameInput = document.getElementById('boardNameInput');
const cancelBoardBtn = document.getElementById('cancelBoardBtn');
const saveBoardBtn = document.getElementById('saveBoardBtn');

const listModalTitle = document.getElementById('listModalTitle');
const listNameInput = document.getElementById('listNameInput');
const cancelListBtn = document.getElementById('cancelListBtn');
const saveListBtn = document.getElementById('saveListBtn');

const cardModalTitle = document.getElementById('cardModalTitle');
const cardTitleInput = document.getElementById('cardTitleInput');
const cardDescInput = document.getElementById('cardDescInput');
const cardDateInput = document.getElementById('cardDateInput');
const cardTagsInput = document.getElementById('cardTagsInput');
const cancelCardBtn = document.getElementById('cancelCardBtn');
const saveCardBtn = document.getElementById('saveCardBtn');

// 拖拽相关变量
let draggedItem = null;
let draggedType = null; // 'list' 或 'card'

// 初始化应用
function init() {
    loadFromLocalStorage();
    renderBoardSelect();
    setupEventListeners();
    
    // 如果没有看板，创建一个默认看板
    if (boards.length === 0) {
        createDefaultBoard();
    }
    
    // 选择第一个看板
    if (boards.length > 0) {
        selectBoard(boards[0].id);
    }
}

// 创建默认看板
function createDefaultBoard() {
    const defaultBoard = {
        id: generateId(),
        name: '我的看板',
        lists: [
            {
                id: generateId(),
                name: '待办',
                cards: [
                    {
                        id: generateId(),
                        title: '欢迎使用看板任务管理',
                        description: '这是一个示例卡片，你可以编辑或删除它。',
                        dueDate: null,
                        tags: ['示例', '欢迎']
                    }
                ]
            },
            {
                id: generateId(),
                name: '进行中',
                cards: []
            },
            {
                id: generateId(),
                name: '已完成',
                cards: []
            }
        ]
    };
    
    boards.push(defaultBoard);
    saveToLocalStorage();
}

// 生成唯一ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// 本地存储操作
function saveToLocalStorage() {
    localStorage.setItem('kanbanBoards', JSON.stringify(boards));
}

function loadFromLocalStorage() {
    const stored = localStorage.getItem('kanbanBoards');
    if (stored) {
        boards = JSON.parse(stored);
    } else {
        boards = [];
    }
}

// 渲染看板选择器
function renderBoardSelect() {
    boardSelect.innerHTML = '<option value="">选择看板</option>';
    
    boards.forEach(board => {
        const option = document.createElement('option');
        option.value = board.id;
        option.textContent = board.name;
        if (board.id === currentBoardId) {
            option.selected = true;
        }
        boardSelect.appendChild(option);
    });
    
    // 显示/隐藏编辑和删除按钮
    if (currentBoardId) {
        editBoardBtn.style.display = 'inline-block';
        deleteBoardBtn.style.display = 'inline-block';
    } else {
        editBoardBtn.style.display = 'none';
        deleteBoardBtn.style.display = 'none';
    }
}

// 选择看板
function selectBoard(boardId) {
    if (!boardId) {
        currentBoardId = null;
        boardsContainer.innerHTML = '';
        renderBoardSelect();
        return;
    }
    
    currentBoardId = boardId;
    renderBoardSelect();
    renderCurrentBoard();
}

// 渲染当前看板
function renderCurrentBoard() {
    const currentBoard = boards.find(b => b.id === currentBoardId);
    if (!currentBoard) {
        boardsContainer.innerHTML = '';
        return;
    }
    
    boardsContainer.innerHTML = '';
    
    currentBoard.lists.forEach((list, listIndex) => {
        const listElement = createListElement(list, listIndex);
        boardsContainer.appendChild(listElement);
    });
}

// 创建列表元素
function createListElement(list, listIndex) {
    const listDiv = document.createElement('div');
    listDiv.className = 'list';
    listDiv.dataset.listId = list.id;
    listDiv.dataset.listIndex = listIndex;
    listDiv.draggable = true;
    
    // 列表头部
    const listHeader = document.createElement('div');
    listHeader.className = 'list-header';
    
    const listName = document.createElement('span');
    listName.textContent = list.name;
    
    const listActions = document.createElement('div');
    listActions.className = 'list-header-actions';
    
    const editListBtn = document.createElement('button');
    editListBtn.textContent = '✏️';
    editListBtn.title = '编辑列表';
    editListBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        openListModal('edit', list);
    });
    
    const deleteListBtn = document.createElement('button');
    deleteListBtn.textContent = '🗑️';
    deleteListBtn.title = '删除列表';
    deleteListBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteList(list.id);
    });
    
    listActions.appendChild(editListBtn);
    listActions.appendChild(deleteListBtn);
    
    listHeader.appendChild(listName);
    listHeader.appendChild(listActions);
    
    // 列表卡片容器
    const cardsContainer = document.createElement('div');
    cardsContainer.className = 'list-cards';
    cardsContainer.dataset.listId = list.id;
    
    list.cards.forEach((card, cardIndex) => {
        const cardElement = createCardElement(card, list.id, cardIndex);
        cardsContainer.appendChild(cardElement);
    });
    
    // 添加卡片按钮
    const addCardBtn = document.createElement('button');
    addCardBtn.className = 'add-card-btn';
    addCardBtn.textContent = '+ 添加卡片';
    addCardBtn.addEventListener('click', () => {
        openCardModal('create', null, list.id);
    });
    
    listDiv.appendChild(listHeader);
    listDiv.appendChild(cardsContainer);
    listDiv.appendChild(addCardBtn);
    
    // 添加拖拽事件
    listDiv.addEventListener('dragstart', handleDragStart);
    listDiv.addEventListener('dragend', handleDragEnd);
    listDiv.addEventListener('dragover', handleDragOver);
    listDiv.addEventListener('dragleave', handleDragLeave);
    listDiv.addEventListener('drop', handleDrop);
    
    return listDiv;
}

// 创建卡片元素
function createCardElement(card, listId, cardIndex) {
    const cardDiv = document.createElement('div');
    cardDiv.className = 'card';
    cardDiv.dataset.cardId = card.id;
    cardDiv.dataset.listId = listId;
    cardDiv.dataset.cardIndex = cardIndex;
    cardDiv.draggable = true;
    
    // 卡片标题
    const cardTitle = document.createElement('div');
    cardTitle.className = 'card-title';
    cardTitle.textContent = card.title;
    
    // 卡片描述
    let cardDesc = null;
    if (card.description) {
        cardDesc = document.createElement('div');
        cardDesc.className = 'card-desc';
        cardDesc.textContent = card.description;
    }
    
    // 卡片标签
    let cardTags = null;
    if (card.tags && card.tags.length > 0) {
        cardTags = document.createElement('div');
        cardTags.className = 'card-tags';
        
        card.tags.forEach(tag => {
            const tagSpan = document.createElement('span');
            tagSpan.className = 'card-tag';
            tagSpan.textContent = tag;
            cardTags.appendChild(tagSpan);
        });
    }
    
    // 卡片底部（截止日期）
    let cardFooter = null;
    if (card.dueDate) {
        cardFooter = document.createElement('div');
        cardFooter.className = 'card-footer';
        
        const dateDiv = document.createElement('div');
        dateDiv.className = 'card-date';
        
        // 检查是否过期
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const dueDate = new Date(card.dueDate);
        
        if (dueDate < today) {
            dateDiv.classList.add('overdue');
        }
        
        dateDiv.innerHTML = `📅 ${formatDate(card.dueDate)}`;
        cardFooter.appendChild(dateDiv);
    }
    
    cardDiv.appendChild(cardTitle);
    if (cardDesc) cardDiv.appendChild(cardDesc);
    if (cardTags) cardDiv.appendChild(cardTags);
    if (cardFooter) cardDiv.appendChild(cardFooter);
    
    // 点击编辑卡片
    cardDiv.addEventListener('click', () => {
        openCardModal('edit', card, listId);
    });
    
    // 添加拖拽事件
    cardDiv.addEventListener('dragstart', handleDragStart);
    cardDiv.addEventListener('dragend', handleDragEnd);
    cardDiv.addEventListener('dragover', handleDragOver);
    cardDiv.addEventListener('dragleave', handleDragLeave);
    cardDiv.addEventListener('drop', handleDrop);
    
    return cardDiv;
}

// 格式化日期
function formatDate(dateStr) {
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    return `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
}

// 拖拽事件处理
function handleDragStart(e) {
    draggedItem = e.target;
    
    if (draggedItem.classList.contains('list')) {
        draggedType = 'list';
    } else if (draggedItem.classList.contains('card')) {
        draggedType = 'card';
    }
    
    draggedItem.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', draggedItem.outerHTML);
}

function handleDragEnd(e) {
    e.target.classList.remove('dragging');
    document.querySelectorAll('.drag-over').forEach(el => {
        el.classList.remove('drag-over');
    });
    draggedItem = null;
    draggedType = null;
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    
    const target = e.target;
    
    // 列表拖拽时，只允许放到其他列表或列表容器上
    if (draggedType === 'list') {
        if (target.classList.contains('list') && target !== draggedItem) {
            target.classList.add('drag-over');
        }
    }
    
    // 卡片拖拽时，只允许放到其他卡片或卡片容器上
    if (draggedType === 'card') {
        if (target.classList.contains('card') && target !== draggedItem) {
            target.classList.add('drag-over');
        } else if (target.classList.contains('list-cards')) {
            target.classList.add('drag-over');
        }
    }
}

function handleDragLeave(e) {
    e.target.classList.remove('drag-over');
}

function handleDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    
    const target = e.target;
    target.classList.remove('drag-over');
    
    if (!draggedItem) return;
    
    // 处理列表拖拽
    if (draggedType === 'list' && target.classList.contains('list') && target !== draggedItem) {
        const draggedListId = draggedItem.dataset.listId;
        const targetListId = target.dataset.listId;
        
        const currentBoard = boards.find(b => b.id === currentBoardId);
        if (!currentBoard) return;
        
        const draggedIndex = currentBoard.lists.findIndex(l => l.id === draggedListId);
        const targetIndex = currentBoard.lists.findIndex(l => l.id === targetListId);
        
        if (draggedIndex !== -1 && targetIndex !== -1) {
            const [draggedList] = currentBoard.lists.splice(draggedIndex, 1);
            currentBoard.lists.splice(targetIndex, 0, draggedList);
            
            saveToLocalStorage();
            renderCurrentBoard();
        }
    }
    
    // 处理卡片拖拽
    if (draggedType === 'card') {
        const draggedCardId = draggedItem.dataset.cardId;
        const draggedListId = draggedItem.dataset.listId;
        
        const currentBoard = boards.find(b => b.id === currentBoardId);
        if (!currentBoard) return;
        
        // 找到被拖拽的卡片
        let draggedCard = null;
        let draggedList = currentBoard.lists.find(l => l.id === draggedListId);
        
        if (draggedList) {
            const cardIndex = draggedList.cards.findIndex(c => c.id === draggedCardId);
            if (cardIndex !== -1) {
                draggedCard = draggedList.cards.splice(cardIndex, 1)[0];
            }
        }
        
        if (!draggedCard) return;
        
        // 处理放到其他卡片上
        if (target.classList.contains('card') && target !== draggedItem) {
            const targetCardId = target.dataset.cardId;
            const targetListId = target.dataset.listId;
            
            const targetList = currentBoard.lists.find(l => l.id === targetListId);
            if (targetList) {
                const targetCardIndex = targetList.cards.findIndex(c => c.id === targetCardId);
                if (targetCardIndex !== -1) {
                    targetList.cards.splice(targetCardIndex, 0, draggedCard);
                } else {
                    targetList.cards.push(draggedCard);
                }
            }
        }
        // 处理放到列表的卡片容器上
        else if (target.classList.contains('list-cards')) {
            const targetListId = target.dataset.listId;
            const targetList = currentBoard.lists.find(l => l.id === targetListId);
            if (targetList) {
                targetList.cards.push(draggedCard);
            }
        }
        
        saveToLocalStorage();
        renderCurrentBoard();
    }
}

// 看板操作
function openBoardModal(mode, board = null) {
    currentModal = 'board';
    editingItem = board;
    
    if (mode === 'create') {
        boardModalTitle.textContent = '创建看板';
        boardNameInput.value = '';
    } else {
        boardModalTitle.textContent = '编辑看板';
        boardNameInput.value = board ? board.name : '';
    }
    
    boardModal.classList.add('show');
    boardNameInput.focus();
}

function closeBoardModal() {
    boardModal.classList.remove('show');
    currentModal = null;
    editingItem = null;
}

function saveBoard() {
    const name = boardNameInput.value.trim();
    if (!name) {
        alert('请输入看板名称');
        return;
    }
    
    if (editingItem) {
        // 编辑现有看板
        const board = boards.find(b => b.id === editingItem.id);
        if (board) {
            board.name = name;
        }
    } else {
        // 创建新看板
        const newBoard = {
            id: generateId(),
            name: name,
            lists: []
        };
        boards.push(newBoard);
        currentBoardId = newBoard.id;
    }
    
    saveToLocalStorage();
    renderBoardSelect();
    renderCurrentBoard();
    closeBoardModal();
}

function deleteBoard() {
    if (!currentBoardId) return;
    
    if (confirm('确定要删除这个看板吗？所有列表和卡片都将被删除。')) {
        boards = boards.filter(b => b.id !== currentBoardId);
        saveToLocalStorage();
        
        if (boards.length > 0) {
            currentBoardId = boards[0].id;
        } else {
            currentBoardId = null;
            createDefaultBoard();
            currentBoardId = boards[0].id;
        }
        
        renderBoardSelect();
        renderCurrentBoard();
    }
}

// 列表操作
function openListModal(mode, list = null, targetListId = null) {
    currentModal = 'list';
    editingItem = list;
    
    if (mode === 'create') {
        listModalTitle.textContent = '创建列表';
        listNameInput.value = '';
    } else {
        listModalTitle.textContent = '编辑列表';
        listNameInput.value = list ? list.name : '';
    }
    
    listModal.classList.add('show');
    listNameInput.focus();
}

function closeListModal() {
    listModal.classList.remove('show');
    currentModal = null;
    editingItem = null;
}

function saveList() {
    const name = listNameInput.value.trim();
    if (!name) {
        alert('请输入列表名称');
        return;
    }
    
    const currentBoard = boards.find(b => b.id === currentBoardId);
    if (!currentBoard) return;
    
    if (editingItem) {
        // 编辑现有列表
        const list = currentBoard.lists.find(l => l.id === editingItem.id);
        if (list) {
            list.name = name;
        }
    } else {
        // 创建新列表
        const newList = {
            id: generateId(),
            name: name,
            cards: []
        };
        currentBoard.lists.push(newList);
    }
    
    saveToLocalStorage();
    renderCurrentBoard();
    closeListModal();
}

function deleteList(listId) {
    const currentBoard = boards.find(b => b.id === currentBoardId);
    if (!currentBoard) return;
    
    if (confirm('确定要删除这个列表吗？所有卡片都将被删除。')) {
        currentBoard.lists = currentBoard.lists.filter(l => l.id !== listId);
        saveToLocalStorage();
        renderCurrentBoard();
    }
}

// 卡片操作
function openCardModal(mode, card = null, listId = null) {
    currentModal = 'card';
    editingItem = card;
    
    if (mode === 'create') {
        cardModalTitle.textContent = '创建卡片';
        cardTitleInput.value = '';
        cardDescInput.value = '';
        cardDateInput.value = '';
        cardTagsInput.value = '';
    } else {
        cardModalTitle.textContent = '编辑卡片';
        cardTitleInput.value = card ? card.title : '';
        cardDescInput.value = card ? (card.description || '') : '';
        cardDateInput.value = card ? (card.dueDate || '') : '';
        cardTagsInput.value = card ? (card.tags ? card.tags.join(', ') : '') : '';
    }
    
    // 存储列表ID用于创建时
    cardModal.dataset.listId = listId || '';
    
    cardModal.classList.add('show');
    cardTitleInput.focus();
}

function closeCardModal() {
    cardModal.classList.remove('show');
    currentModal = null;
    editingItem = null;
}

function saveCard() {
    const title = cardTitleInput.value.trim();
    if (!title) {
        alert('请输入卡片标题');
        return;
    }
    
    const description = cardDescInput.value.trim();
    const dueDate = cardDateInput.value || null;
    const tagsStr = cardTagsInput.value.trim();
    const tags = tagsStr ? tagsStr.split(/[,，]/).map(t => t.trim()).filter(t => t) : [];
    
    const currentBoard = boards.find(b => b.id === currentBoardId);
    if (!currentBoard) return;
    
    if (editingItem) {
        // 编辑现有卡片
        for (const list of currentBoard.lists) {
            const card = list.cards.find(c => c.id === editingItem.id);
            if (card) {
                card.title = title;
                card.description = description;
                card.dueDate = dueDate;
                card.tags = tags;
                break;
            }
        }
    } else {
        // 创建新卡片
        const listId = cardModal.dataset.listId;
        const targetList = currentBoard.lists.find(l => l.id === listId);
        
        if (targetList) {
            const newCard = {
                id: generateId(),
                title: title,
                description: description,
                dueDate: dueDate,
                tags: tags
            };
            targetList.cards.push(newCard);
        }
    }
    
    saveToLocalStorage();
    renderCurrentBoard();
    closeCardModal();
}

// 设置事件监听器
function setupEventListeners() {
    // 看板选择
    boardSelect.addEventListener('change', (e) => {
        selectBoard(e.target.value);
    });
    
    // 看板按钮
    createBoardBtn.addEventListener('click', () => {
        openBoardModal('create');
    });
    
    editBoardBtn.addEventListener('click', () => {
        const currentBoard = boards.find(b => b.id === currentBoardId);
        if (currentBoard) {
            openBoardModal('edit', currentBoard);
        }
    });
    
    deleteBoardBtn.addEventListener('click', deleteBoard);
    
    // 添加列表按钮
    addListBtn.addEventListener('click', () => {
        openListModal('create');
    });
    
    // 模态框按钮
    cancelBoardBtn.addEventListener('click', closeBoardModal);
    saveBoardBtn.addEventListener('click', saveBoard);
    
    cancelListBtn.addEventListener('click', closeListModal);
    saveListBtn.addEventListener('click', saveList);
    
    cancelCardBtn.addEventListener('click', closeCardModal);
    saveCardBtn.addEventListener('click', saveCard);
    
    // 点击模态框外部关闭
    boardModal.addEventListener('click', (e) => {
        if (e.target === boardModal) {
            closeBoardModal();
        }
    });
    
    listModal.addEventListener('click', (e) => {
        if (e.target === listModal) {
            closeListModal();
        }
    });
    
    cardModal.addEventListener('click', (e) => {
        if (e.target === cardModal) {
            closeCardModal();
        }
    });
    
    // 键盘事件
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (currentModal === 'board') closeBoardModal();
            if (currentModal === 'list') closeListModal();
            if (currentModal === 'card') closeCardModal();
        }
        
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            if (currentModal === 'board') saveBoard();
            if (currentModal === 'list') saveList();
            if (currentModal === 'card') saveCard();
        }
    });
}

// 启动应用
init();
