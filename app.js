/**
 * 看板任务管理应用主逻辑
 */

const App = {
    currentBoardId: null,
    editingBoardId: null,
    editingListId: null,
    editingCardData: null,
    draggedElement: null,
    draggedType: null,

    init() {
        this.bindEvents();
        this.loadInitialData();
    },

    bindEvents() {
        document.getElementById('createBoardBtn').addEventListener('click', () => this.openBoardModal());
        document.getElementById('createFirstBoardBtn').addEventListener('click', () => this.openBoardModal());
        document.getElementById('editBoardBtn').addEventListener('click', () => this.openBoardModal(this.currentBoardId));
        document.getElementById('deleteBoardBtn').addEventListener('click', () => this.confirmDeleteBoard());

        document.getElementById('boardSelect').addEventListener('change', (e) => this.selectBoard(e.target.value));

        document.getElementById('boardForm').addEventListener('submit', (e) => this.handleBoardFormSubmit(e));
        document.getElementById('closeBoardModal').addEventListener('click', () => this.closeModal('boardModal'));
        document.getElementById('cancelBoardBtn').addEventListener('click', () => this.closeModal('boardModal'));

        document.getElementById('listForm').addEventListener('submit', (e) => this.handleListFormSubmit(e));
        document.getElementById('closeListModal').addEventListener('click', () => this.closeModal('listModal'));
        document.getElementById('cancelListBtn').addEventListener('click', () => this.closeModal('listModal'));

        document.getElementById('cardForm').addEventListener('submit', (e) => this.handleCardFormSubmit(e));
        document.getElementById('closeCardModal').addEventListener('click', () => this.closeModal('cardModal'));
        document.getElementById('cancelCardBtn').addEventListener('click', () => this.closeModal('cardModal'));

        document.getElementById('closeCardDetailModal').addEventListener('click', () => this.closeModal('cardDetailModal'));

        document.getElementById('closeConfirmModal').addEventListener('click', () => this.closeModal('confirmModal'));
        document.getElementById('cancelConfirmBtn').addEventListener('click', () => this.closeModal('confirmModal'));

        document.getElementById('addListBtn').addEventListener('click', () => this.openListModal());

        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeModal(modal.id);
                }
            });
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal.active').forEach(modal => {
                    this.closeModal(modal.id);
                });
            }
        });
    },

    loadInitialData() {
        const savedBoardId = Storage.getCurrentBoardId();
        const boards = Storage.getBoards();

        this.updateBoardSelector(boards);

        if (boards.length === 0) {
            this.showEmptyState();
        } else {
            const boardId = savedBoardId || boards[0].id;
            this.selectBoard(boardId);
        }
    },

    updateBoardSelector(boards) {
        const select = document.getElementById('boardSelect');
        select.innerHTML = '';

        if (boards.length === 0) {
            const defaultOption = document.createElement('option');
            defaultOption.value = '';
            defaultOption.textContent = '选择看板';
            select.appendChild(defaultOption);
        } else {
            boards.forEach(board => {
                const option = document.createElement('option');
                option.value = board.id;
                option.textContent = board.name;
                if (board.id === this.currentBoardId) {
                    option.selected = true;
                }
                select.appendChild(option);
            });
        }
    },

    selectBoard(boardId) {
        if (!boardId) {
            const boards = Storage.getBoards();
            if (boards.length > 0) {
                boardId = this.currentBoardId || boards[0].id;
            } else {
                this.showEmptyState();
                return;
            }
        }

        const board = Storage.getBoardById(boardId);
        if (!board) {
            const boards = Storage.getBoards();
            if (boards.length > 0) {
                boardId = boards[0].id;
                return this.selectBoard(boardId);
            } else {
                this.showEmptyState();
                return;
            }
        }

        this.currentBoardId = boardId;
        Storage.setCurrentBoardId(boardId);

        document.getElementById('boardSelect').value = boardId;

        this.showBoardContent(board);
        this.renderLists(board);
    },

    showEmptyState() {
        this.currentBoardId = null;
        document.getElementById('boardTitleSection').style.display = 'none';
        document.getElementById('kanbanContainer').style.display = 'none';
        document.getElementById('emptyState').style.display = 'flex';
    },

    showBoardContent(board) {
        document.getElementById('emptyState').style.display = 'none';
        document.getElementById('boardTitleSection').style.display = 'block';
        document.getElementById('kanbanContainer').style.display = 'block';

        document.getElementById('boardTitle').textContent = board.name;
        document.getElementById('boardDescription').textContent = board.description || '';
    },

    openBoardModal(boardId = null) {
        this.editingBoardId = boardId;
        const modal = document.getElementById('boardModal');
        const form = document.getElementById('boardForm');
        const title = document.getElementById('boardModalTitle');

        form.reset();

        if (boardId) {
            const board = Storage.getBoardById(boardId);
            if (board) {
                title.textContent = '编辑看板';
                document.getElementById('boardName').value = board.name;
                document.getElementById('boardDesc').value = board.description || '';
            }
        } else {
            title.textContent = '新建看板';
        }

        this.openModal('boardModal');
        document.getElementById('boardName').focus();
    },

    handleBoardFormSubmit(e) {
        e.preventDefault();
        const name = document.getElementById('boardName').value.trim();
        const description = document.getElementById('boardDesc').value.trim();

        if (!name) {
            return;
        }

        if (this.editingBoardId) {
            Storage.updateBoard(this.editingBoardId, { name, description });
        } else {
            const newBoard = Storage.createBoard(name, description);
            this.currentBoardId = newBoard.id;
            Storage.setCurrentBoardId(newBoard.id);
        }

        this.closeModal('boardModal');
        this.loadInitialData();
    },

    confirmDeleteBoard() {
        if (!this.currentBoardId) {
            return;
        }

        const board = Storage.getBoardById(this.currentBoardId);
        if (!board) {
            return;
        }

        const confirmMessage = document.getElementById('confirmMessage');
        confirmMessage.textContent = `确定要删除看板"${board.name}"吗？所有列表和任务卡片都将被删除，此操作无法撤销。`;

        const confirmBtn = document.getElementById('confirmDeleteBtn');
        confirmBtn.onclick = () => this.deleteBoard();

        this.openModal('confirmModal');
    },

    deleteBoard() {
        if (!this.currentBoardId) {
            return;
        }

        Storage.deleteBoard(this.currentBoardId);
        this.currentBoardId = null;
        this.closeModal('confirmModal');
        this.loadInitialData();
    },

    renderLists(board) {
        const container = document.getElementById('listsContainer');
        container.innerHTML = '';

        const lists = Storage.getLists(board.id);

        lists.forEach(list => {
            const listElement = this.createListElement(list, board.id);
            container.appendChild(listElement);
        });
    },

    createListElement(list, boardId) {
        const div = document.createElement('div');
        div.className = 'list';
        div.dataset.listId = list.id;
        div.draggable = true;

        div.innerHTML = `
            <div class="list-header">
                <span class="list-title">${this.escapeHtml(list.name)}</span>
                <div class="list-actions">
                    <button class="list-action-btn edit-list" title="编辑列表">✏️</button>
                    <button class="list-action-btn delete-list" title="删除列表">🗑️</button>
                </div>
            </div>
            <div class="list-cards" data-list-id="${list.id}">
                <!-- 卡片将动态生成 -->
            </div>
            <button class="add-card-btn" data-list-id="${list.id}">
                <span>+</span> 添加卡片
            </button>
        `;

        const cards = Storage.getCards(boardId, list.id);
        const cardsContainer = div.querySelector('.list-cards');

        cards.forEach(card => {
            const cardElement = this.createCardElement(card, boardId, list.id);
            cardsContainer.appendChild(cardElement);
        });

        div.querySelector('.edit-list').addEventListener('click', () => {
            this.openListModal(list.id, list.name);
        });

        div.querySelector('.delete-list').addEventListener('click', () => {
            this.confirmDeleteList(list.id, list.name);
        });

        div.querySelector('.add-card-btn').addEventListener('click', () => {
            this.openCardModal(list.id);
        });

        this.setupListDragEvents(div, list.id);
        this.setupListCardsDragEvents(cardsContainer, list.id, boardId);

        return div;
    },

    createCardElement(card, boardId, listId) {
        const div = document.createElement('div');
        div.className = 'card';
        div.dataset.cardId = card.id;
        div.dataset.listId = listId;
        div.dataset.boardId = boardId;
        div.draggable = true;

        let dueDateClass = '';
        let dueDateText = '';
        if (card.dueDate) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const dueDate = new Date(card.dueDate);
            dueDate.setHours(0, 0, 0, 0);

            if (dueDate < today) {
                dueDateClass = 'overdue';
                dueDateText = '已过期';
            } else if (dueDate.getTime() === today.getTime()) {
                dueDateClass = 'today';
                dueDateText = '今天';
            } else {
                dueDateText = this.formatDate(card.dueDate);
            }
        }

        let tagsHtml = '';
        if (card.tags && card.tags.length > 0) {
            tagsHtml = '<div class="card-tags">';
            card.tags.forEach(tag => {
                if (tag.trim()) {
                    tagsHtml += `<span class="card-tag">${this.escapeHtml(tag.trim())}</span>`;
                }
            });
            tagsHtml += '</div>';
        }

        div.innerHTML = `
            <div class="card-title">${this.escapeHtml(card.title)}</div>
            ${card.description ? `<div class="card-description">${this.escapeHtml(card.description)}</div>` : ''}
            ${tagsHtml}
            ${card.dueDate ? `<div class="card-meta"><span class="card-due-date ${dueDateClass}">📅 ${dueDateText}</span></div>` : ''}
        `;

        div.addEventListener('click', (e) => {
            if (!e.target.closest('.list-actions') && !e.target.closest('.add-card-btn')) {
                this.openCardDetailModal(boardId, listId, card.id);
            }
        });

        this.setupCardDragEvents(div, card.id, listId, boardId);

        return div;
    },

    openListModal(listId = null, listName = '') {
        this.editingListId = listId;
        const form = document.getElementById('listForm');
        const title = document.getElementById('listModalTitle');

        form.reset();

        if (listId) {
            title.textContent = '编辑列表';
            document.getElementById('listName').value = listName;
        } else {
            title.textContent = '新建列表';
        }

        this.openModal('listModal');
        document.getElementById('listName').focus();
    },

    handleListFormSubmit(e) {
        e.preventDefault();
        const name = document.getElementById('listName').value.trim();

        if (!name || !this.currentBoardId) {
            return;
        }

        if (this.editingListId) {
            Storage.updateList(this.currentBoardId, this.editingListId, { name });
        } else {
            Storage.createList(this.currentBoardId, name);
        }

        this.closeModal('listModal');
        this.selectBoard(this.currentBoardId);
    },

    confirmDeleteList(listId, listName) {
        const confirmMessage = document.getElementById('confirmMessage');
        confirmMessage.textContent = `确定要删除列表"${listName}"吗？所有任务卡片都将被删除，此操作无法撤销。`;

        const confirmBtn = document.getElementById('confirmDeleteBtn');
        confirmBtn.onclick = () => {
            Storage.deleteList(this.currentBoardId, listId);
            this.closeModal('confirmModal');
            this.selectBoard(this.currentBoardId);
        };

        this.openModal('confirmModal');
    },

    openCardModal(listId = null, cardId = null) {
        this.editingCardData = null;
        const form = document.getElementById('cardForm');
        const title = document.getElementById('cardModalTitle');

        form.reset();

        if (cardId && listId) {
            const card = Storage.getCardById(this.currentBoardId, listId, cardId);
            if (card) {
                this.editingCardData = { listId, cardId };
                title.textContent = '编辑任务卡片';
                document.getElementById('cardTitle').value = card.title;
                document.getElementById('cardDescription').value = card.description || '';
                document.getElementById('cardDueDate').value = card.dueDate || '';
                document.getElementById('cardTags').value = (card.tags || []).join(', ');
            }
        } else {
            this.editingCardData = { listId, cardId: null };
            title.textContent = '新建任务卡片';
        }

        this.openModal('cardModal');
        document.getElementById('cardTitle').focus();
    },

    handleCardFormSubmit(e) {
        e.preventDefault();
        const title = document.getElementById('cardTitle').value.trim();
        const description = document.getElementById('cardDescription').value.trim();
        const dueDate = document.getElementById('cardDueDate').value || null;
        const tagsInput = document.getElementById('cardTags').value;
        const tags = tagsInput ? tagsInput.split(',').map(t => t.trim()).filter(t => t) : [];

        if (!title || !this.editingCardData) {
            return;
        }

        const cardData = { title, description, dueDate, tags };

        if (this.editingCardData.cardId) {
            Storage.updateCard(
                this.currentBoardId,
                this.editingCardData.listId,
                this.editingCardData.cardId,
                cardData
            );
        } else {
            Storage.createCard(
                this.currentBoardId,
                this.editingCardData.listId,
                cardData
            );
        }

        this.closeModal('cardModal');
        this.selectBoard(this.currentBoardId);
    },

    openCardDetailModal(boardId, listId, cardId) {
        const card = Storage.getCardById(boardId, listId, cardId);
        if (!card) {
            return;
        }

        const container = document.getElementById('cardDetailContent');

        let dueDateDisplay = '';
        if (card.dueDate) {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const dueDate = new Date(card.dueDate);
            dueDate.setHours(0, 0, 0, 0);

            let status = '';
            if (dueDate < today) {
                status = '（已过期）';
            } else if (dueDate.getTime() === today.getTime()) {
                status = '（今天）';
            }

            dueDateDisplay = this.formatDate(card.dueDate) + status;
        }

        let tagsHtml = '';
        if (card.tags && card.tags.length > 0) {
            tagsHtml = '<div class="card-detail-tags">';
            card.tags.forEach(tag => {
                if (tag.trim()) {
                    tagsHtml += `<span class="card-tag">${this.escapeHtml(tag.trim())}</span>`;
                }
            });
            tagsHtml += '</div>';
        }

        container.innerHTML = `
            <div class="card-detail-section">
                <div class="card-detail-label">标题</div>
                <div class="card-detail-value">${this.escapeHtml(card.title)}</div>
            </div>
            ${card.description ? `
            <div class="card-detail-section">
                <div class="card-detail-label">描述</div>
                <div class="card-detail-value">${this.escapeHtml(card.description).replace(/\n/g, '<br>')}</div>
            </div>
            ` : ''}
            ${dueDateDisplay ? `
            <div class="card-detail-section">
                <div class="card-detail-label">截止日期</div>
                <div class="card-detail-value">📅 ${dueDateDisplay}</div>
            </div>
            ` : ''}
            ${tagsHtml ? `
            <div class="card-detail-section">
                <div class="card-detail-label">标签</div>
                ${tagsHtml}
            </div>
            ` : ''}
            <div class="card-detail-section">
                <div class="card-detail-label">创建时间</div>
                <div class="card-detail-value">${this.formatDateTime(card.createdAt)}</div>
            </div>
            ${card.updatedAt !== card.createdAt ? `
            <div class="card-detail-section">
                <div class="card-detail-label">最后更新</div>
                <div class="card-detail-value">${this.formatDateTime(card.updatedAt)}</div>
            </div>
            ` : ''}
            <div class="card-detail-actions">
                <button class="btn btn-primary" id="editCardDetailBtn">✏️ 编辑</button>
                <button class="btn btn-danger" id="deleteCardDetailBtn">🗑️ 删除</button>
            </div>
        `;

        document.getElementById('editCardDetailBtn').addEventListener('click', () => {
            this.closeModal('cardDetailModal');
            this.openCardModal(listId, cardId);
        });

        document.getElementById('deleteCardDetailBtn').addEventListener('click', () => {
            this.confirmDeleteCard(boardId, listId, cardId, card.title);
        });

        this.openModal('cardDetailModal');
    },

    confirmDeleteCard(boardId, listId, cardId, cardTitle) {
        this.closeModal('cardDetailModal');

        const confirmMessage = document.getElementById('confirmMessage');
        confirmMessage.textContent = `确定要删除任务"${cardTitle}"吗？此操作无法撤销。`;

        const confirmBtn = document.getElementById('confirmDeleteBtn');
        confirmBtn.onclick = () => {
            Storage.deleteCard(boardId, listId, cardId);
            this.closeModal('confirmModal');
            this.selectBoard(this.currentBoardId);
        };

        this.openModal('confirmModal');
    },

    setupListDragEvents(listElement, listId) {
        listElement.addEventListener('dragstart', (e) => {
            if (e.target.closest('.list-actions') || e.target.closest('.add-card-btn') || e.target.closest('.card')) {
                e.preventDefault();
                return;
            }
            this.draggedElement = listElement;
            this.draggedType = 'list';
            listElement.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
        });

        listElement.addEventListener('dragend', () => {
            listElement.classList.remove('dragging');
            this.draggedElement = null;
            this.draggedType = null;

            document.querySelectorAll('.list.drag-over').forEach(el => {
                el.classList.remove('drag-over');
            });
        });

        listElement.addEventListener('dragover', (e) => {
            if (this.draggedType !== 'list') return;

            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';

            if (listElement !== this.draggedElement) {
                listElement.classList.add('drag-over');
            }
        });

        listElement.addEventListener('dragleave', () => {
            listElement.classList.remove('drag-over');
        });

        listElement.addEventListener('drop', (e) => {
            if (this.draggedType !== 'list') return;

            e.preventDefault();
            listElement.classList.remove('drag-over');

            if (listElement !== this.draggedElement) {
                this.reorderLists(listElement, this.draggedElement);
            }
        });
    },

    reorderLists(targetList, draggedList) {
        const container = document.getElementById('listsContainer');
        const lists = Array.from(container.children);
        const draggedIndex = lists.indexOf(draggedList);
        const targetIndex = lists.indexOf(targetList);

        if (draggedIndex < targetIndex) {
            targetList.after(draggedList);
        } else {
            targetList.before(draggedList);
        }

        const newOrder = Array.from(container.children).map(list => list.dataset.listId);
        Storage.updateListsOrder(this.currentBoardId, newOrder);
    },

    setupListCardsDragEvents(cardsContainer, listId, boardId) {
        cardsContainer.addEventListener('dragover', (e) => {
            if (this.draggedType !== 'card') return;

            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';

            cardsContainer.classList.add('drag-over');
        });

        cardsContainer.addEventListener('dragleave', () => {
            cardsContainer.classList.remove('drag-over');
        });

        cardsContainer.addEventListener('drop', (e) => {
            if (this.draggedType !== 'card') return;

            e.preventDefault();
            cardsContainer.classList.remove('drag-over');

            const draggedCard = this.draggedElement;
            if (!draggedCard) return;

            const fromListId = draggedCard.dataset.listId;
            const cardId = draggedCard.dataset.cardId;

            if (fromListId !== listId) {
                this.moveCardToList(draggedCard, fromListId, listId, cardId, boardId, -1);
            }
        });
    },

    setupCardDragEvents(cardElement, cardId, listId, boardId) {
        cardElement.addEventListener('dragstart', (e) => {
            e.stopPropagation();
            this.draggedElement = cardElement;
            this.draggedType = 'card';
            cardElement.classList.add('dragging');
            e.dataTransfer.effectAllowed = 'move';
        });

        cardElement.addEventListener('dragend', () => {
            cardElement.classList.remove('dragging');
            this.draggedElement = null;
            this.draggedType = null;

            document.querySelectorAll('.card.drag-over').forEach(el => {
                el.classList.remove('drag-over');
            });
            document.querySelectorAll('.list-cards.drag-over').forEach(el => {
                el.classList.remove('drag-over');
            });
        });

        cardElement.addEventListener('dragover', (e) => {
            if (this.draggedType !== 'card') return;

            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';

            if (cardElement !== this.draggedElement) {
                cardElement.classList.add('drag-over');
            }
        });

        cardElement.addEventListener('dragleave', () => {
            cardElement.classList.remove('drag-over');
        });

        cardElement.addEventListener('drop', (e) => {
            if (this.draggedType !== 'card') return;

            e.preventDefault();
            e.stopPropagation();

            cardElement.classList.remove('drag-over');

            const draggedCard = this.draggedElement;
            if (!draggedCard || cardElement === draggedCard) return;

            const fromListId = draggedCard.dataset.listId;
            const toListId = cardElement.dataset.listId;
            const draggedCardId = draggedCard.dataset.cardId;

            const cardsContainer = cardElement.parentElement;
            const cards = Array.from(cardsContainer.children);
            let targetIndex = cards.indexOf(cardElement);

            const rect = cardElement.getBoundingClientRect();
            const midY = rect.top + rect.height / 2;
            if (e.clientY > midY) {
                targetIndex += 1;
            }

            if (fromListId === toListId) {
                this.reorderCardsInList(draggedCard, cardElement, toListId, boardId, targetIndex);
            } else {
                this.moveCardToList(draggedCard, fromListId, toListId, draggedCardId, boardId, targetIndex);
            }
        });
    },

    reorderCardsInList(draggedCard, targetCard, listId, boardId, targetIndex) {
        const cardsContainer = targetCard.parentElement;
        const cards = Array.from(cardsContainer.children);
        const draggedIndex = cards.indexOf(draggedCard);

        if (draggedIndex < targetIndex) {
            targetCard.after(draggedCard);
        } else {
            targetCard.before(draggedCard);
        }

        const newOrder = Array.from(cardsContainer.children).map(card => card.dataset.cardId);
        Storage.updateCardsOrder(boardId, listId, newOrder);
    },

    moveCardToList(draggedCard, fromListId, toListId, cardId, boardId, targetIndex) {
        const toList = document.querySelector(`.list-cards[data-list-id="${toListId}"]`);
        if (!toList) return;

        if (targetIndex >= 0 && targetIndex < toList.children.length) {
            toList.children[targetIndex].before(draggedCard);
        } else {
            toList.appendChild(draggedCard);
        }

        draggedCard.dataset.listId = toListId;

        const actualIndex = Array.from(toList.children).indexOf(draggedCard);
        Storage.moveCard(boardId, fromListId, toListId, cardId, actualIndex);

        const fromCardsContainer = document.querySelector(`.list-cards[data-list-id="${fromListId}"]`);
        if (fromCardsContainer) {
            const fromOrder = Array.from(fromCardsContainer.children).map(card => card.dataset.cardId);
            Storage.updateCardsOrder(boardId, fromListId, fromOrder);
        }

        const toOrder = Array.from(toList.children).map(card => card.dataset.cardId);
        Storage.updateCardsOrder(boardId, toListId, toOrder);
    },

    openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('active');
        }
    },

    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('active');
        }
        this.editingBoardId = null;
        this.editingListId = null;
        this.editingCardData = null;
    },

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    formatDate(dateStr) {
        const date = new Date(dateStr);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    },

    formatDateTime(timestamp) {
        const date = new Date(timestamp);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day} ${hours}:${minutes}`;
    }
};

document.addEventListener('DOMContentLoaded', () => {
    App.init();
});
