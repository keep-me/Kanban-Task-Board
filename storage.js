/**
 * 本地存储模块 - 使用 localStorage 存储看板数据
 * 数据结构：
 * {
 *   boards: [
 *     {
 *       id: "board_xxx",
 *       name: "看板名称",
 *       description: "看板描述",
 *       createdAt: 时间戳,
 *       updatedAt: 时间戳,
 *       lists: [
 *         {
 *           id: "list_xxx",
 *           name: "列表名称",
 *           order: 0,
 *           createdAt: 时间戳,
 *           cards: [
 *             {
 *               id: "card_xxx",
 *               title: "卡片标题",
 *               description: "卡片描述",
 *               dueDate: "2026-01-01",
 *               tags: ["标签1", "标签2"],
 *               order: 0,
 *               createdAt: 时间戳,
 *               updatedAt: 时间戳
 *             }
 *           ]
 *         }
 *       ]
 *     }
 *   ],
 *   currentBoardId: "board_xxx"
 * }
 */

const Storage = {
    STORAGE_KEY: 'kanban_task_board_data',

    generateId(prefix = 'id') {
        return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    },

    getInitialData() {
        return {
            boards: [],
            currentBoardId: null
        };
    },

    getAllData() {
        try {
            const data = localStorage.getItem(this.STORAGE_KEY);
            if (data) {
                return JSON.parse(data);
            }
        } catch (e) {
            console.error('读取存储数据失败:', e);
        }
        return this.getInitialData();
    },

    saveData(data) {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
            return true;
        } catch (e) {
            console.error('保存数据失败:', e);
            return false;
        }
    },

    getBoards() {
        const data = this.getAllData();
        return data.boards || [];
    },

    getBoardById(boardId) {
        const boards = this.getBoards();
        return boards.find(board => board.id === boardId) || null;
    },

    createBoard(name, description = '') {
        const data = this.getAllData();
        const now = Date.now();
        const newBoard = {
            id: this.generateId('board'),
            name: name,
            description: description,
            createdAt: now,
            updatedAt: now,
            lists: []
        };
        data.boards.push(newBoard);
        this.saveData(data);
        return newBoard;
    },

    updateBoard(boardId, updates) {
        const data = this.getAllData();
        const boardIndex = data.boards.findIndex(board => board.id === boardId);
        if (boardIndex === -1) {
            return null;
        }
        data.boards[boardIndex] = {
            ...data.boards[boardIndex],
            ...updates,
            updatedAt: Date.now()
        };
        this.saveData(data);
        return data.boards[boardIndex];
    },

    deleteBoard(boardId) {
        const data = this.getAllData();
        const initialLength = data.boards.length;
        data.boards = data.boards.filter(board => board.id !== boardId);
        if (data.currentBoardId === boardId) {
            data.currentBoardId = data.boards.length > 0 ? data.boards[0].id : null;
        }
        const deleted = data.boards.length < initialLength;
        this.saveData(data);
        return deleted;
    },

    getCurrentBoardId() {
        const data = this.getAllData();
        return data.currentBoardId;
    },

    setCurrentBoardId(boardId) {
        const data = this.getAllData();
        data.currentBoardId = boardId;
        this.saveData(data);
        return true;
    },

    getLists(boardId) {
        const board = this.getBoardById(boardId);
        if (!board) {
            return [];
        }
        return (board.lists || []).sort((a, b) => (a.order || 0) - (b.order || 0));
    },

    getListById(boardId, listId) {
        const board = this.getBoardById(boardId);
        if (!board || !board.lists) {
            return null;
        }
        return board.lists.find(list => list.id === listId) || null;
    },

    createList(boardId, name) {
        const data = this.getAllData();
        const boardIndex = data.boards.findIndex(board => board.id === boardId);
        if (boardIndex === -1) {
            return null;
        }
        const lists = data.boards[boardIndex].lists || [];
        const maxOrder = lists.reduce((max, list) => Math.max(max, list.order || 0), -1);
        const newList = {
            id: this.generateId('list'),
            name: name,
            order: maxOrder + 1,
            createdAt: Date.now(),
            cards: []
        };
        data.boards[boardIndex].lists = [...lists, newList];
        data.boards[boardIndex].updatedAt = Date.now();
        this.saveData(data);
        return newList;
    },

    updateList(boardId, listId, updates) {
        const data = this.getAllData();
        const boardIndex = data.boards.findIndex(board => board.id === boardId);
        if (boardIndex === -1) {
            return null;
        }
        const listIndex = data.boards[boardIndex].lists.findIndex(list => list.id === listId);
        if (listIndex === -1) {
            return null;
        }
        data.boards[boardIndex].lists[listIndex] = {
            ...data.boards[boardIndex].lists[listIndex],
            ...updates
        };
        data.boards[boardIndex].updatedAt = Date.now();
        this.saveData(data);
        return data.boards[boardIndex].lists[listIndex];
    },

    deleteList(boardId, listId) {
        const data = this.getAllData();
        const boardIndex = data.boards.findIndex(board => board.id === boardId);
        if (boardIndex === -1) {
            return false;
        }
        const initialLength = data.boards[boardIndex].lists.length;
        data.boards[boardIndex].lists = data.boards[boardIndex].lists.filter(list => list.id !== listId);
        const deleted = data.boards[boardIndex].lists.length < initialLength;
        if (deleted) {
            data.boards[boardIndex].lists.sort((a, b) => (a.order || 0) - (b.order || 0));
            data.boards[boardIndex].lists.forEach((list, index) => {
                list.order = index;
            });
            data.boards[boardIndex].updatedAt = Date.now();
        }
        this.saveData(data);
        return deleted;
    },

    updateListsOrder(boardId, listsOrder) {
        const data = this.getAllData();
        const boardIndex = data.boards.findIndex(board => board.id === boardId);
        if (boardIndex === -1) {
            return false;
        }
        listsOrder.forEach((listId, index) => {
            const listIndex = data.boards[boardIndex].lists.findIndex(list => list.id === listId);
            if (listIndex !== -1) {
                data.boards[boardIndex].lists[listIndex].order = index;
            }
        });
        data.boards[boardIndex].updatedAt = Date.now();
        this.saveData(data);
        return true;
    },

    getCards(boardId, listId) {
        const list = this.getListById(boardId, listId);
        if (!list) {
            return [];
        }
        return (list.cards || []).sort((a, b) => (a.order || 0) - (b.order || 0));
    },

    getCardById(boardId, listId, cardId) {
        const list = this.getListById(boardId, listId);
        if (!list || !list.cards) {
            return null;
        }
        return list.cards.find(card => card.id === cardId) || null;
    },

    createCard(boardId, listId, cardData) {
        const data = this.getAllData();
        const boardIndex = data.boards.findIndex(board => board.id === boardId);
        if (boardIndex === -1) {
            return null;
        }
        const listIndex = data.boards[boardIndex].lists.findIndex(list => list.id === listId);
        if (listIndex === -1) {
            return null;
        }
        const cards = data.boards[boardIndex].lists[listIndex].cards || [];
        const maxOrder = cards.reduce((max, card) => Math.max(max, card.order || 0), -1);
        const now = Date.now();
        const newCard = {
            id: this.generateId('card'),
            title: cardData.title || '',
            description: cardData.description || '',
            dueDate: cardData.dueDate || null,
            tags: cardData.tags || [],
            order: maxOrder + 1,
            createdAt: now,
            updatedAt: now
        };
        data.boards[boardIndex].lists[listIndex].cards = [...cards, newCard];
        data.boards[boardIndex].updatedAt = now;
        this.saveData(data);
        return newCard;
    },

    updateCard(boardId, listId, cardId, updates) {
        const data = this.getAllData();
        const boardIndex = data.boards.findIndex(board => board.id === boardId);
        if (boardIndex === -1) {
            return null;
        }
        const listIndex = data.boards[boardIndex].lists.findIndex(list => list.id === listId);
        if (listIndex === -1) {
            return null;
        }
        const cardIndex = data.boards[boardIndex].lists[listIndex].cards.findIndex(card => card.id === cardId);
        if (cardIndex === -1) {
            return null;
        }
        data.boards[boardIndex].lists[listIndex].cards[cardIndex] = {
            ...data.boards[boardIndex].lists[listIndex].cards[cardIndex],
            ...updates,
            updatedAt: Date.now()
        };
        data.boards[boardIndex].updatedAt = Date.now();
        this.saveData(data);
        return data.boards[boardIndex].lists[listIndex].cards[cardIndex];
    },

    deleteCard(boardId, listId, cardId) {
        const data = this.getAllData();
        const boardIndex = data.boards.findIndex(board => board.id === boardId);
        if (boardIndex === -1) {
            return false;
        }
        const listIndex = data.boards[boardIndex].lists.findIndex(list => list.id === listId);
        if (listIndex === -1) {
            return false;
        }
        const initialLength = data.boards[boardIndex].lists[listIndex].cards.length;
        data.boards[boardIndex].lists[listIndex].cards = data.boards[boardIndex].lists[listIndex].cards.filter(card => card.id !== cardId);
        const deleted = data.boards[boardIndex].lists[listIndex].cards.length < initialLength;
        if (deleted) {
            data.boards[boardIndex].lists[listIndex].cards.sort((a, b) => (a.order || 0) - (b.order || 0));
            data.boards[boardIndex].lists[listIndex].cards.forEach((card, index) => {
                card.order = index;
            });
            data.boards[boardIndex].updatedAt = Date.now();
        }
        this.saveData(data);
        return deleted;
    },

    moveCard(boardId, fromListId, toListId, cardId, newIndex) {
        const data = this.getAllData();
        const boardIndex = data.boards.findIndex(board => board.id === boardId);
        if (boardIndex === -1) {
            return false;
        }
        const fromListIndex = data.boards[boardIndex].lists.findIndex(list => list.id === fromListId);
        if (fromListIndex === -1) {
            return false;
        }
        const toListIndex = data.boards[boardIndex].lists.findIndex(list => list.id === toListId);
        if (toListIndex === -1) {
            return false;
        }
        const cardIndex = data.boards[boardIndex].lists[fromListIndex].cards.findIndex(card => card.id === cardId);
        if (cardIndex === -1) {
            return false;
        }
        const [card] = data.boards[boardIndex].lists[fromListIndex].cards.splice(cardIndex, 1);
        card.updatedAt = Date.now();
        data.boards[boardIndex].lists[toListIndex].cards.splice(newIndex, 0, card);
        data.boards[boardIndex].lists[toListIndex].cards.forEach((c, index) => {
            c.order = index;
        });
        if (fromListId !== toListId) {
            data.boards[boardIndex].lists[fromListIndex].cards.forEach((c, index) => {
                c.order = index;
            });
        }
        data.boards[boardIndex].updatedAt = Date.now();
        this.saveData(data);
        return true;
    },

    updateCardsOrder(boardId, listId, cardsOrder) {
        const data = this.getAllData();
        const boardIndex = data.boards.findIndex(board => board.id === boardId);
        if (boardIndex === -1) {
            return false;
        }
        const listIndex = data.boards[boardIndex].lists.findIndex(list => list.id === listId);
        if (listIndex === -1) {
            return false;
        }
        cardsOrder.forEach((cardId, index) => {
            const cardIndex = data.boards[boardIndex].lists[listIndex].cards.findIndex(card => card.id === cardId);
            if (cardIndex !== -1) {
                data.boards[boardIndex].lists[listIndex].cards[cardIndex].order = index;
            }
        });
        data.boards[boardIndex].updatedAt = Date.now();
        this.saveData(data);
        return true;
    },

    clearAllData() {
        localStorage.removeItem(this.STORAGE_KEY);
    },

    exportData() {
        const data = this.getAllData();
        return JSON.stringify(data, null, 2);
    },

    importData(jsonData) {
        try {
            const parsed = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;
            this.saveData(parsed);
            return true;
        } catch (e) {
            console.error('导入数据失败:', e);
            return false;
        }
    }
};

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Storage;
}
