'use strict';

// Emoji list for the picker
const EMOJI_LIST = ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😚', '😙', '🥲', '😋', '😛', '😜', '🤪', '😌', '😑', '😶', '🤐', '🤨', '🤔', '🤫', '🤭', '🤥', '😲', '😳', '🥺', '😦', '😧', '😨', '😰', '😥', '😢', '😭', '😱', '😖', '😣', '😞', '😓', '😩', '😫', '🥱', '😤', '😡', '😠', '🤬', '😈', '👿', '💀', '☠️', '💩', '🤡', '👹', '👺', '👻', '👽', '👾', '🤖', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾', '🙈', '🙉', '🙊', '💋', '💌', '💔', '💕', '💖', '💗', '💓', '💞', '💝', '💟', '👋', '🤚', '🖐️', '✋', '🖖', '👌', '🤌', '🤏', '✌️', '🤞', '🫰', '🤟', '🤘', '🤙', '👍', '👎', '✊', '👊', '🤛', '🤜', '👏', '🙌', '👐', '🤲', '🤝', '🤜', '🦶', '🦵', '🦾', '🦿', '💪', '🫀', '🫁', '🦴', '🦷', '🦳', '🦲', '🌰', '🎃', '🎄', '🌳', '🌲', '🌴', '🌵', '🌾', '🌿', '☘️', '🍀', '🎍', '🎎', '🎏', '🎀', '🎁', '🎈', '🎉', '🎊', '🎆', '🎇', '🎓', '⚽', '⚾', '🥎', '🎾', '🏀', '🏐', '🏈', '🏉', '🎿', '⛸️', '🛷', '🛹', '🎣', '🎽', '🎿', '⛷️', '🏂', '🚣', '🏄', '🏊', '⛹️', '🏋️', '🚴', '🚵', '🤸', '🤼', '🤽', '🤾', '🤹', '🧘', '🎪', '🎨', '🎬', '🎤', '🎧', '🎼', '🎹', '🥁', '🎷', '🎺', '🎸', '🎻', '🎲', '♟️', '🎯', '🎳', '🎮', '🎰', '🧩', '🚗', '🚕', '🚙', '🚌', '🚎', '🏎️', '🚓', '🚑', '🚒', '🚐', '🛻', '🚚', '🚛', '🚜', '🏍️', '🏍️', '🛵', '🦯', '🦽', '🦼', '🛺', '🚲', '🛴', '🛹', '🛼', '🚏', '⛽', '🚨', '🚥', '🚦', '🛑', '🚧', '⚓', '⛵', '🚤', '🛳️', '⛴️', '🛥️', '🚢', '🚧', '✈️', '🛩️', '🛫', '🛬', '🛰️', '💺', '🛶', '⛷️', '🚁', '🛻', '🚟', '🚠', '🚡', '🛢️', '⛽', '🚨', '🚥', '🚦', '🛑', '🚧', '🚀', '🛸', '⏰', '⌚', '⏱️', '⏲️', '🧭', '🌍', '🌎', '🌏', '🗺️', '🗿', '⛰️', '🌋', '⛰️', '🏔️', '🏕️', '⛺', '⛰️', '🏠', '🏡', '🏢', '🏣', '🏤', '🏥', '🏦', '🏧', '🏨', '🏩', '🏪', '🏫', '🏬', '🏭', '🏯', '🏰', '💒', '🗼', '🗽', '⛪', '🕌', '🕍', '🛕', '🕋', '⌛', '⏳', '⌚', '⏰', '⏱️', '⏲️', '🧿', '💈', '💉', '💊', '🚪', '🛗', '🛏️', '🛋️', '🪑', '🚽', '🚿', '🛁', '🪒', '🧴', '🛎️', '🔔', '🔕', '🎓', '🎏', '🎀', '🎁', '🏆', '🏅', '🥇', '🥈', '🥉', '⭐', '⭐', '⚡', '☄️', '💥', '🔥', '🌪️', '🌈', '☀️', '🌤️', '⛅', '🌥️', '☁️', '🌦️', '🌧️', '⛈️', '🌩️', '🌨️', '❄️', '☃️', '⛄', '🌬️', '💨', '💧', '💦', '☔', '🍏', '🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🍈', '🍒', '🍑', '🥭', '🍍', '🥥', '🥑', '🍆', '🍅', '🌶️', '🌽', '🥒', '🥬', '🥦', '🧄', '🧅', '🍄', '🥜', '🌰', '🍞', '🥐', '🥖', '🥨', '🥯', '🥞', '🧇', '🥚', '🍳', '🧈', '🥞', '🥓', '🥔', '🍟', '🍕', '🌭', '🥪', '🌮', '🌯', '🥙', '🧆', '🍔', '🍟', '🍖', '🍗', '🥩', '🌭', '🍝', '🍜', '🍲', '🍛', '🍣', '🍱', '🥘', '🍢', '🍙', '🍚', '🍤', '🍠', '🥟', '🥠', '🍢', '🍣', '🍣', '🍥', '🥮', '🍡', '🥟', '🦪', '🍦', '🍧', '🍨', '🍩', '🍪', '🌰', '🎂', '🍰', '🎉', '🎊', '🎈', '🎀', '🎁', '☕', '🍵', '🍶', '🍾', '🍷', '🍸', '🍹', '🍺', '🍻', '🥂', '🥃', '🍼', '🥛', '🍶', '🍯', '🥊', '⚽', '⚾', '🥎', '🎾', '🏀', '🏐', '🏈', '🏉', '🎿', '⛸️', '🛷', '🛹', '🎣', '🎽', '🥊', '🥋', '🎽', '🎿', '⛷️', '🏂', '🚣', '🏄', '🏊', '⛹️', '🏋️', '🚴', '🚵', '🤸', '🤼', '🤽', '🤾', '🤹', '🧘', '🧗', '🧗‍♂️', '🧗‍♀️', '🚀', '🛸'];

let CHAT_API_BASE = typeof API_BASE_URL !== 'undefined' && API_BASE_URL ? API_BASE_URL : (window.location && window.location.origin ? window.location.origin : '');
let chatSocket = null;
let currentUser = null;
let conversations = [];
let currentRoomId = null;
let isLoadingConversations = false;

const chatDom = {
  shellMeta: null,
  searchInput: null,
  searchResults: null,
  searchEmptyState: null,
  conversationList: null,
  chatWindowTitle: null,
  chatWindowSub: null,
  chatWindowEmpty: null,
  chatMessages: null,
  chatForm: null,
  chatInput: null,
  chatSendButton: null,
  userName: null,
  profileAvatar: null,
  profileEntry: null
};

function loadCachedUser() {
  try {
    const role = localStorage.getItem('userRole');
    let raw = null;
    if (role === 'student') {
      raw = localStorage.getItem('studentProfile') || localStorage.getItem('user');
    } else if (role === 'teacher') {
      raw = localStorage.getItem('teacherProfile') || localStorage.getItem('user');
    } else {
      raw = localStorage.getItem('user');
    }
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed._id) return null;
    if (role && parsed.role && parsed.role !== role) return null;
    return parsed;
  } catch (e) {
    console.error('Error reading cached user for chat:', e);
    return null;
  }
}

async function fetchCurrentUserFromApi(token) {
  try {
    const resp = await fetch(`${CHAT_API_BASE}/api/auth/profile`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    if (!resp.ok) {
      console.warn('Chat profile API error:', resp.status, resp.statusText);
      return null;
    }
    const data = await resp.json();
    const user = data && data.data && data.data.user;
    if (!user || !user._id) return null;
    try {
      localStorage.setItem('user', JSON.stringify(user));
      if (user.role === 'student') {
        localStorage.setItem('studentProfile', JSON.stringify(user));
        localStorage.setItem('userRole', 'student');
      } else if (user.role === 'teacher') {
        localStorage.setItem('teacherProfile', JSON.stringify(user));
        localStorage.setItem('userRole', 'teacher');
      }
    } catch (_) {}
    return user;
  } catch (e) {
    console.error('Chat profile fetch error:', e);
    return null;
  }
}

async function ensureCurrentUser() {
  if (currentUser && currentUser._id) return currentUser;
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = '../../login.html';
    return null;
  }
  const cached = loadCachedUser();
  if (cached) {
    currentUser = cached;
    return currentUser;
  }
  const fetched = await fetchCurrentUserFromApi(token);
  if (!fetched) {
    chatDom.shellMeta && (chatDom.shellMeta.textContent = 'Unable to load your profile. Please log in again.');
    return null;
  }
  currentUser = fetched;
  return currentUser;
}

function hydrateHeaderProfile() {
  if (!currentUser) return;
  if (chatDom.userName) {
    const displayName = (`${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim()) || currentUser.fullName || 'User';
    chatDom.userName.textContent = displayName;
  }
  if (chatDom.profileAvatar) {
    const avatarSrc = currentUser.profilePicture || currentUser.profile?.avatar;
    if (avatarSrc) {
      chatDom.profileAvatar.src = avatarSrc;
    }
  }
}

function setShellMeta(text) {
  if (chatDom.shellMeta) {
    chatDom.shellMeta.textContent = text;
  }
}

async function loadConversations() {
  if (!CHAT_API_BASE) return;
  const token = localStorage.getItem('token');
  if (!token) return;
  if (isLoadingConversations) return;
  isLoadingConversations = true;
  try {
    const resp = await fetch(`${CHAT_API_BASE}/api/chat/rooms`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    if (!resp.ok) {
      console.warn('Failed to load chat rooms:', resp.status, resp.statusText);
      return;
    }
    const result = await resp.json();
    const rooms = (result && result.data) || [];
    const myId = currentUser && currentUser._id ? String(currentUser._id) : null;
    rooms.sort((a, b) => {
      const at = a.lastMessageAt || a.updatedAt || a.createdAt || 0;
      const bt = b.lastMessageAt || b.updatedAt || b.createdAt || 0;
      return new Date(bt) - new Date(at);
    });
    // Preserve unreadCount from existing conversations
    const unreadMap = {};
    conversations.forEach(conv => {
      unreadMap[conv.id] = conv.unreadCount || 0;
    });
    conversations = rooms.map(room => {
      const newConv = buildConversationModel(room, myId);
      newConv.unreadCount = unreadMap[newConv.id] || 0;
      return newConv;
    });
    renderConversationList();
  } catch (e) {
    console.error('Error loading chat rooms:', e);
  } finally {
    isLoadingConversations = false;
  }
}

function buildConversationModel(room, myId) {
  const isGroup = room.type === 'group' || !!room.classId;
  const members = Array.isArray(room.members) ? room.members : [];
  let other = null;
  if (!isGroup && members.length) {
    other = members.find(m => String(m._id || m.id || m) !== String(myId));
    if (!other && members[0]) other = members[0];
  }

  let otherId = null;
  let firstName = '';
  let lastName = '';
  let name = '';
  let role = '';
  let otherClass = null;
  let otherSubject = null;
  let profilePicture = null;
  let indexNo = null;

  if (isGroup) {
    const className = room.classId && room.classId.name;
    const roomName = room.name || className;
    name = roomName || 'Class Chat';
    role = 'class group';
    otherClass = className || null;
  } else {
    otherId = other && (other._id || other.id || other.userId);
    firstName = other && other.firstName ? other.firstName : '';
    lastName = other && other.lastName ? other.lastName : '';
    name = (firstName || lastName) ? `${firstName} ${lastName}`.trim() : (other && other.email) || 'Conversation';
    role = other && other.role ? other.role : room.type === 'direct' ? 'user' : 'group';
    otherClass = other && other.profile && other.profile.class;
    otherSubject = other && other.profile && other.profile.subject;
    profilePicture = other && (other.profilePicture || (other.profile && other.profile.avatar));
    indexNo = other && other.indexNo;
  }

  const initialsSource = name || role || 'Chat';
  const initials = initialsSource
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(p => p[0].toUpperCase())
    .join('') || 'U';
  return {
    id: room._id,
    raw: room,
    otherUserId: otherId ? String(otherId) : null,
    otherName: name,
    otherRole: role,
    otherClass,
    otherSubject,
    profilePicture,
    indexNo,
    initials,
    unreadCount: 0,
    lastMessageAt: room.lastMessageAt || room.updatedAt || room.createdAt || null
  };
}

function renderConversationList() {
  if (!chatDom.conversationList) return;
  const list = chatDom.conversationList;
  list.innerHTML = '';
  if (!conversations.length) {
    const empty = document.createElement('div');
    empty.className = 'chat-search-empty';
    empty.textContent = 'No conversations yet. Search for someone to start chatting.';
    list.appendChild(empty);
    return;
  }
  conversations.forEach(conv => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'chat-conversation-item' + (currentRoomId === conv.id ? ' active' : '');
    item.dataset.roomId = conv.id;
    
    // Create avatar wrapper for positioning badge
    const avatarWrapper = document.createElement('div');
    avatarWrapper.className = 'chat-avatar-wrapper';
    
    // Create avatar element
    const avatar = document.createElement('div');
    avatar.className = 'chat-avatar';
    
    if (conv.profilePicture) {
      // Use actual profile picture
      const img = document.createElement('img');
      img.src = conv.profilePicture;
      img.alt = conv.otherName || 'Avatar';
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.borderRadius = '50%';
      img.style.objectFit = 'cover';
      avatar.appendChild(img);
    } else {
      // Fallback to initials
      avatar.textContent = conv.initials;
    }
    
    // Add unread badge on avatar
    if (conv.unreadCount > 0) {
      const badge = document.createElement('div');
      badge.className = 'chat-avatar-badge';
      badge.textContent = conv.unreadCount > 99 ? '99+' : conv.unreadCount;
      avatarWrapper.appendChild(badge);
    }
    
    avatarWrapper.appendChild(avatar);
    
    const main = document.createElement('div');
    main.className = 'chat-conversation-main';
    const nameEl = document.createElement('div');
    nameEl.className = 'chat-conversation-name';
    nameEl.textContent = conv.otherName || 'Conversation';
    const sub = document.createElement('div');
    sub.className = 'chat-conversation-sub';
    const parts = [];
    if (conv.otherRole) parts.push(conv.otherRole.charAt(0).toUpperCase() + conv.otherRole.slice(1));
    if (conv.otherClass) parts.push(conv.otherClass);
    if (conv.otherSubject) parts.push(conv.otherSubject);
    sub.textContent = parts.join(' • ');
    main.appendChild(nameEl);
    main.appendChild(sub);
    const meta = document.createElement('div');
    meta.className = 'chat-conversation-meta';
    if (conv.lastMessageAt) {
      const time = document.createElement('div');
      time.className = 'chat-conversation-time';
      const d = new Date(conv.lastMessageAt);
      time.textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      meta.appendChild(time);
    }
    item.appendChild(avatarWrapper);
    item.appendChild(main);
    item.appendChild(meta);
    item.addEventListener('click', () => {
      selectConversation(conv.id);
    });
    list.appendChild(item);
  });
}

async function ensureClassRooms() {
  if (!CHAT_API_BASE) return;
  const token = localStorage.getItem('token');
  if (!token) return;
  try {
    const resp = await fetch(`${CHAT_API_BASE}/api/chat/class-rooms`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    if (!resp.ok) {
      console.warn('Failed to ensure class chat rooms:', resp.status, resp.statusText);
    }
  } catch (e) {
    console.error('Error ensuring class chat rooms:', e);
  }
}

function renderSearchResults(users) {
  if (!chatDom.searchResults) return;
  const container = chatDom.searchResults;
  container.innerHTML = '';
  if (!users || !users.length) {
    const empty = document.createElement('div');
    empty.className = 'chat-search-empty';
    const role = currentUser && currentUser.role;
    let emptyText = 'No users found for this search.';
    if (role === 'student') {
      emptyText = 'No teachers found for this search.';
    } else if (role === 'teacher') {
      emptyText = 'No students found for this search.';
    } else if (role === 'admin') {
      emptyText = 'No teachers or students found for this search.';
    }
    empty.textContent = emptyText;
    container.appendChild(empty);
    return;
  }
  users.forEach(user => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'chat-search-item';
    item.dataset.userId = user._id;
    const name = (`${user.firstName || ''} ${user.lastName || ''}`.trim()) || user.email || 'User';
    const metaParts = [];
    if (user.role) metaParts.push(user.role.charAt(0).toUpperCase() + user.role.slice(1));
    if (user.profile && user.profile.class) metaParts.push(user.profile.class);
    if (user.profile && user.profile.subject) metaParts.push(user.profile.subject);
    const indexNo = user.indexNo || user.profile?.indexNo;
    if (indexNo) metaParts.push(indexNo);
    const nameEl = document.createElement('div');
    nameEl.className = 'chat-search-name';
    nameEl.textContent = name;
    const metaEl = document.createElement('div');
    metaEl.className = 'chat-search-meta';
    metaEl.textContent = metaParts.join(' • ');
    item.appendChild(nameEl);
    item.appendChild(metaEl);
    item.addEventListener('click', () => {
      startDirectChatWithUser(user._id);
    });
    container.appendChild(item);
  });
}

let searchDebounceTimer = null;

function handleSearchInput() {
  if (!chatDom.searchInput) return;
  const value = chatDom.searchInput.value.trim();
  if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
  if (!value || value.length < 2) {
    if (chatDom.searchResults) {
      chatDom.searchResults.innerHTML = '';
      const empty = document.createElement('div');
      empty.className = 'chat-search-empty';
      empty.textContent = 'Type at least 2 characters to search.';
      chatDom.searchResults.appendChild(empty);
    }
    return;
  }
  searchDebounceTimer = setTimeout(() => {
    runUserSearch(value);
  }, 300);
}

async function runUserSearch(query) {
  const token = localStorage.getItem('token');
  if (!token || !CHAT_API_BASE) return;
  try {
    const url = `${CHAT_API_BASE}/api/chat/search-users?q=${encodeURIComponent(query)}`;
    const resp = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    if (!resp.ok) {
      console.warn('Search users failed:', resp.status, resp.statusText);
      return;
    }
    const result = await resp.json();
    const users = (result && result.data) || [];
    renderSearchResults(users);
  } catch (e) {
    console.error('Search users error:', e);
  }
}

async function startDirectChatWithUser(targetUserId) {
  const token = localStorage.getItem('token');
  if (!token || !CHAT_API_BASE) return;
  try {
    if (chatDom.chatSendButton) {
      chatDom.chatSendButton.disabled = true;
    }
    const resp = await fetch(`${CHAT_API_BASE}/api/chat/direct`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ userId: targetUserId })
    });
    if (!resp.ok) {
      console.warn('Create direct chat failed:', resp.status, resp.statusText);
      return;
    }
    const result = await resp.json();
    const room = result && result.data;
    if (!room || !room._id) return;
    await loadConversations();
    selectConversation(room._id);
  } catch (e) {
    console.error('Error creating direct chat:', e);
  } finally {
    if (chatDom.chatSendButton) {
      chatDom.chatSendButton.disabled = false;
    }
  }
}

async function selectConversation(roomId) {
  if (!roomId) return;
  currentRoomId = roomId;
  renderConversationList();
  const conv = conversations.find(c => c.id === roomId);
  if (conv) {
    // Clear unread count when conversation is opened
    conv.unreadCount = 0;
    
    // Update profile header with all information (name, ID, role, avatar)
    const isAdminLayout = localStorage.getItem('userRole') === 'admin';
    const headerId = isAdminLayout ? 'chatHeaderInfo' : 'chatHeaderInfoDefault';
    const placeholderId = isAdminLayout ? 'chatHeaderPlaceholder' : 'chatHeaderPlaceholderDefault';
    const avatarId = isAdminLayout ? 'chatHeaderAvatar' : 'chatHeaderAvatarDefault';
    const idId = isAdminLayout ? 'chatHeaderId' : 'chatHeaderIdDefault';
    const nameId = isAdminLayout ? 'chatHeaderName' : 'chatHeaderNameDefault';
    const roleId = isAdminLayout ? 'chatHeaderRole' : 'chatHeaderRoleDefault';
    
    const headerInfoContainer = document.getElementById(headerId);
    const placeholderDiv = document.getElementById(placeholderId);
    
    if (headerInfoContainer && placeholderDiv) {
      // Hide placeholder and show profile info
      placeholderDiv.style.display = 'none';
      headerInfoContainer.style.display = 'flex';
      
      // Update avatar
      const avatarWrapperEl = document.querySelector(isAdminLayout ? '#chatHeaderInfo .chat-header-avatar-wrapper' : '#chatHeaderInfoDefault .chat-header-avatar-wrapper');
      if (avatarWrapperEl) {
        avatarWrapperEl.innerHTML = ''; // Clear previous avatar
        if (conv.profilePicture) {
          // If we have a profile picture, use img element
          const img = document.createElement('img');
          img.className = 'chat-header-avatar';
          img.src = conv.profilePicture;
          img.alt = conv.otherName || 'Avatar';
          avatarWrapperEl.appendChild(img);
        } else {
          // Use initials in a div
          const initDiv = document.createElement('div');
          initDiv.className = 'chat-header-avatar-init';
          initDiv.textContent = conv.initials || '?';
          avatarWrapperEl.appendChild(initDiv);
        }
      }
      
      // Update ID
      const idEl = document.getElementById(idId);
      if (idEl) {
        idEl.textContent = conv.indexNo || '';
      }
      
      // Update name
      const nameEl = document.getElementById(nameId);
      if (nameEl) {
        nameEl.textContent = conv.otherName || 'Conversation';
      }
      
      // Update role
      const roleEl = document.getElementById(roleId);
      if (roleEl) {
        const roleLabel = conv.otherRole ? conv.otherRole.charAt(0).toUpperCase() + conv.otherRole.slice(1) : '';
        roleEl.textContent = roleLabel;
      }
    }
  }
  if (chatDom.chatWindowEmpty) {
    chatDom.chatWindowEmpty.style.display = 'none';
  }
  if (chatDom.chatMessages) {
    chatDom.chatMessages.style.display = 'flex';
  }
  // Show chat input form when a conversation is opened
  if (chatDom.chatForm) {
    try { chatDom.chatForm.style.display = 'flex'; } catch (e) {}
  }
  await loadMessagesForRoom(roomId);
  if (chatSocket && chatSocket.connected) {
    try {
      chatSocket.emit('joinRoom', { roomId });
    } catch (e) {
      console.error('joinRoom emit error:', e);
    }
  }
}

async function loadMessagesForRoom(roomId) {
  const token = localStorage.getItem('token');
  if (!token || !CHAT_API_BASE) return;
  try {
    const resp = await fetch(`${CHAT_API_BASE}/api/chat/rooms/${roomId}/messages?limit=50`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    if (!resp.ok) {
      console.warn('Failed to load messages for room:', roomId, resp.status, resp.statusText);
      return;
    }
    const result = await resp.json();
    const messages = (result && result.data) || [];
    renderMessages(messages);
  } catch (e) {
    console.error('Error loading messages for room:', roomId, e);
  }
}

// Helper function to format timestamps WhatsApp-style
function formatWhatsAppTime(date) {
  if (!date) return '';
  const now = new Date();
  const messageDate = new Date(date);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const messageDay = new Date(messageDate.getFullYear(), messageDate.getMonth(), messageDate.getDate());
  
  const time = messageDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  
  // Same day - show time only
  if (messageDay.getTime() === today.getTime()) {
    return time;
  }
  
  // Yesterday - show "Yesterday"
  if (messageDay.getTime() === yesterday.getTime()) {
    return `Yesterday ${time}`;
  }
  
  // This week - show day name
  const daysAgo = Math.floor((today - messageDay) / (1000 * 60 * 60 * 24));
  if (daysAgo < 7) {
    const dayName = messageDate.toLocaleDateString([], { weekday: 'short' });
    return `${dayName} ${time}`;
  }
  
  // Older - show full date
  return messageDate.toLocaleDateString([], { month: 'short', day: 'numeric', year: messageDate.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
}

// Decode HTML entities (e.g. &#128512;) to their characters so emojis render
function decodeHTMLEntities(str) {
  if (!str) return '';
  try {
    const txt = document.createElement('textarea');
    txt.innerHTML = str;
    return txt.value;
  } catch (e) {
    return str;
  }
}

async function deleteMessage(messageId) {
  if (!confirm('Delete this message?')) return;
  
  const token = localStorage.getItem('token');
  if (!token || !CHAT_API_BASE) return;
  
  try {
    const resp = await fetch(`${CHAT_API_BASE}/api/chat/messages/${messageId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (!resp.ok) {
      console.error('Failed to delete message:', resp.status);
      alert('Failed to delete message');
      return;
    }
    
    const result = await resp.json();
    if (result.success) {
      // Remove message from DOM
      const msgElement = document.querySelector(`[data-message-id="${messageId}"]`);
      if (msgElement) {
        msgElement.remove();
      }
      
      // Emit deletion via socket to other users
      if (chatSocket && currentRoomId) {
        chatSocket.emit('messageDeleted', {
          messageId,
          roomId: currentRoomId
        });
      }
    }
  } catch (e) {
    console.error('Delete message error:', e);
    alert('Error deleting message');
  }
}

function renderMessages(messages) {
  if (!chatDom.chatMessages) return;
  const container = chatDom.chatMessages;
  container.innerHTML = '';
  const myId = currentUser && currentUser._id ? String(currentUser._id) : null;
  if (!messages || !messages.length) {
    const empty = document.createElement('div');
    empty.className = 'chat-window-empty';
    empty.textContent = 'No messages yet. Say hello!';
    container.appendChild(empty);
    return;
  }
  
  let lastDate = null;
  messages.forEach(msg => {
    // Add date divider if date changed
    const msgDate = msg.createdAt ? new Date(msg.createdAt) : null;
    if (msgDate) {
      const msgDay = new Date(msgDate.getFullYear(), msgDate.getMonth(), msgDate.getDate());
      const lastDay = lastDate ? new Date(lastDate.getFullYear(), lastDate.getMonth(), lastDate.getDate()) : null;
      
      if (!lastDay || msgDay.getTime() !== lastDay.getTime()) {
        const divider = document.createElement('div');
        divider.className = 'chat-date-divider';
        const span = document.createElement('span');
        const today = new Date();
        const todayDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        
        if (msgDay.getTime() === todayDay.getTime()) {
          span.textContent = 'Today';
        } else {
          const yesterday = new Date(todayDay);
          yesterday.setDate(yesterday.getDate() - 1);
          if (msgDay.getTime() === yesterday.getTime()) {
            span.textContent = 'Yesterday';
          } else {
            span.textContent = msgDate.toLocaleDateString([], { month: 'short', day: 'numeric', year: msgDate.getFullYear() !== today.getFullYear() ? 'numeric' : undefined });
          }
        }
        divider.appendChild(span);
        container.appendChild(divider);
        lastDate = msgDate;
      }
    }
    
    appendMessage(msg, myId);
  });
  container.scrollTop = container.scrollHeight;
}

function appendMessage(message, myIdOverride) {
  if (!chatDom.chatMessages || !message) return;
  const container = chatDom.chatMessages;
  const myId = myIdOverride || (currentUser && currentUser._id && String(currentUser._id));
  const sender = message.sender || {};
  const senderId = sender._id || sender.id || sender.userId;
  const isOwn = myId && senderId && String(senderId) === String(myId);
  const row = document.createElement('div');
  row.className = 'chat-message-row' + (isOwn ? ' own' : '');
  row.dataset.messageId = message._id;
  
  // Create profile picture element if not own message
  if (!isOwn) {
    const avatarEl = document.createElement('img');
    avatarEl.className = 'chat-message-avatar';
    const profilePic = sender.profilePicture || (sender.profile && sender.profile.avatar);
    if (profilePic) {
      avatarEl.src = profilePic;
      avatarEl.alt = `${sender.firstName || 'User'}'s avatar`;
    } else {
      // Use initials as fallback
      const initials = `${sender.firstName || 'U'} ${sender.lastName || ''}`.trim();
      avatarEl.style.display = 'none'; // Hide img, we'll show initials instead
      const avatarInit = document.createElement('div');
      avatarInit.className = 'chat-message-avatar-init';
      avatarInit.textContent = initials.charAt(0).toUpperCase();
      row.appendChild(avatarInit);
    }
    if (profilePic) {
      row.appendChild(avatarEl);
    }
  }
  
  const bubble = document.createElement('div');
  bubble.className = 'chat-message-bubble';
  
  // Add delete button container for own messages
  const bubbleWrapper = document.createElement('div');
  bubbleWrapper.className = 'chat-bubble-wrapper';
  if (isOwn) {
    bubbleWrapper.style.position = 'relative';
    bubbleWrapper.style.display = 'flex';
    bubbleWrapper.style.alignItems = 'center';
    bubbleWrapper.style.gap = '8px';
  }
  
  const meta = document.createElement('div');
  meta.className = 'chat-message-meta';
  const nameEl = document.createElement('span');
  nameEl.className = 'chat-message-sender';
  const name = (sender.firstName || sender.lastName) ? `${sender.firstName || ''} ${sender.lastName || ''}`.trim() : (sender.role || 'User');
  nameEl.textContent = name || 'User';
  const timeEl = document.createElement('span');
  timeEl.className = 'chat-message-time';
  const createdAt = message.createdAt ? new Date(message.createdAt) : null;
  timeEl.textContent = createdAt ? formatWhatsAppTime(createdAt) : '';
  meta.appendChild(nameEl);
  if (timeEl.textContent) {
    meta.appendChild(timeEl);
  }
  const body = document.createElement('div');
  const rawContent = message.content || '';
  // Decode HTML entities before assigning text to preserve emojis encoded as entities
  body.textContent = decodeHTMLEntities(rawContent);
  bubble.appendChild(meta);
  bubble.appendChild(body);
  
  // Add delete button for own messages
  if (isOwn) {
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'chat-message-delete-btn';
    deleteBtn.innerHTML = '×';
    deleteBtn.title = 'Delete message';
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteMessage(message._id);
    });
    bubbleWrapper.appendChild(bubble);
    bubbleWrapper.appendChild(deleteBtn);
    row.appendChild(bubbleWrapper);
  } else {
    row.appendChild(bubble);
  }
  
  container.appendChild(row);
  container.scrollTop = container.scrollHeight;
}

function initSocket() {
  if (typeof io === 'undefined') {
    setShellMeta('Real-time connection not available. Messages will still send, but auto-updates are limited.');
    return;
  }
  const token = localStorage.getItem('token');
  if (!token || !CHAT_API_BASE) return;
  try {
    chatSocket = io(CHAT_API_BASE, {
      auth: { token }
    });
    chatSocket.on('connect', () => {
      setShellMeta('Connected');
      if (currentRoomId) {
        try {
          chatSocket.emit('joinRoom', { roomId: currentRoomId });
        } catch (e) {
          console.error('joinRoom on connect error:', e);
        }
      }
    });
    chatSocket.on('connect_error', (err) => {
      console.error('Chat socket connect_error:', err);
      setShellMeta('Connection issue. Messages may be delayed.');
    });
    chatSocket.on('message', (payload) => {
      try {
        if (!payload || !payload.roomId || !payload.message) return;
        if (payload.roomId === currentRoomId) {
          appendMessage(payload.message);
        } else {
          // Increment unread count and move conversation to top (WhatsApp style)
          const convIndex = conversations.findIndex(c => c.id === payload.roomId);
          if (convIndex !== -1) {
            const conv = conversations[convIndex];
            conv.unreadCount++;
            // Move to top
            conversations.splice(convIndex, 1);
            conversations.unshift(conv);
            renderConversationList();
          }
        }
        loadConversations();
      } catch (e) {
        console.error('Chat message handler error:', e);
      }
    });
    chatSocket.on('messageSent', (payload) => {
      try {
        // Handle confirmation that sender's message was sent
        if (!payload || !payload.roomId || !payload.message) return;
        if (payload.roomId === currentRoomId) {
          appendMessage(payload.message);
        }
        loadConversations();
      } catch (e) {
        console.error('Chat messageSent handler error:', e);
      }
    });
    chatSocket.on('messageDeleted', (payload) => {
      try {
        // Handle real-time message deletion from other users
        if (!payload || !payload.messageId) return;
        const msgElement = document.querySelector(`[data-message-id="${payload.messageId}"]`);
        if (msgElement) {
          msgElement.remove();
        }
      } catch (e) {
        console.error('Chat messageDeleted handler error:', e);
      }
    });
    chatSocket.on('messageNotification', () => {
      loadConversations();
    });
  } catch (e) {
    console.error('Error initializing chat socket:', e);
  }
}

function initChatForm() {
  if (!chatDom.chatForm || !chatDom.chatInput) return;
  chatDom.chatForm.addEventListener('submit', function (e) {
    e.preventDefault();
    const value = chatDom.chatInput.value.trim();
    if (!value || !currentRoomId) return;
    const token = localStorage.getItem('token');
    if (!token) return;
    // Log content for debugging (shows emoji characters and code points)
    try {

    } catch (e) {}

    if (chatSocket && chatSocket.connected) {
      try {
        chatSocket.emit('sendMessage', {
          roomId: currentRoomId,
          content: value
        });
        chatDom.chatInput.value = '';
        return;
      } catch (err) {
        console.error('Error emitting sendMessage:', err);
      }
    }

    // Fallback: send via REST API when socket is not connected
    (async () => {
      try {
        const resp = await fetch(`${CHAT_API_BASE}/api/chat/rooms/${currentRoomId}/messages`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ content: value })
        });
        if (!resp.ok) {
          console.error('Fallback send message failed:', resp.status, resp.statusText);
          return;
        }
        const result = await resp.json();
        const msg = result && result.data;
        if (msg) {
          appendMessage(msg);
          // If needed, refresh conversations list
          loadConversations();
        }
        chatDom.chatInput.value = '';
      } catch (err) {
        console.error('Fallback send message error:', err);
      }
    })();
  });

  // Initialize emoji pickers
  initEmojiPicker();
}

function initEmojiPicker() {
  const userRole = localStorage.getItem('userRole');
  const isAdmin = userRole === 'admin';
  
  // Set up emoji pickers for both layouts
  const pickerButtonId = isAdmin ? 'emojiPickerBtn' : 'emojiPickerBtnDefault';
  const pickerContainerId = isAdmin ? 'emojiPickerContainer' : 'emojiPickerContainerDefault';
  const chatInputId = isAdmin ? 'chatInput' : 'chatInputDefault';
  
  setupEmojiPickerForElement(pickerButtonId, pickerContainerId, chatInputId);
}

function setupEmojiPickerForElement(buttonId, containerId, inputId) {
  const button = document.getElementById(buttonId);
  const container = document.getElementById(containerId);
  const input = document.getElementById(inputId);
  
  if (!button || !container || !input) return;
  
  // Create emoji grid
  if (container.innerHTML === '') {
    EMOJI_LIST.forEach(emoji => {
      const emojiItem = document.createElement('div');
      emojiItem.className = 'emoji-item';
      emojiItem.textContent = emoji;
      emojiItem.addEventListener('click', () => {
        input.value += emoji;
        input.focus();
        container.style.display = 'none';
      });
      container.appendChild(emojiItem);
    });
  }
  
  // Toggle emoji picker visibility
  button.addEventListener('click', (e) => {
    e.preventDefault();
    container.style.display = container.style.display === 'none' ? 'grid' : 'none';
  });
  
  // Close emoji picker when clicking outside
  document.addEventListener('click', (e) => {
    if (e.target !== button && e.target !== container && !container.contains(e.target)) {
      container.style.display = 'none';
    }
  });
}

async function initChatPage() {
  const userRole = localStorage.getItem('userRole');
  const isAdmin = userRole === 'admin';
  
  // Select appropriate DOM elements based on layout
  if (isAdmin) {
    // Admin layout elements
    chatDom.shellMeta = document.getElementById('chatShellMeta');
    chatDom.searchInput = document.getElementById('userSearchInput');
    chatDom.searchResults = document.getElementById('searchResults');
    chatDom.searchEmptyState = document.getElementById('searchEmptyState');
    chatDom.conversationList = document.getElementById('conversationList');
    chatDom.chatWindowTitle = document.getElementById('chatWindowTitle');
    chatDom.chatWindowSub = document.getElementById('chatWindowSub');
    chatDom.chatWindowEmpty = document.getElementById('chatWindowEmpty');
    chatDom.chatMessages = document.getElementById('chatMessages');
    chatDom.chatForm = document.getElementById('chatForm');
    chatDom.chatInput = document.getElementById('chatInput');
    chatDom.chatSendButton = document.getElementById('chatSendButton');
    chatDom.userName = document.getElementById('userName');
    chatDom.profileAvatar = document.getElementById('profileAvatar');
    chatDom.profileEntry = document.getElementById('profileEntry');
  } else {
    // Default layout elements (student/teacher)
    chatDom.shellMeta = document.getElementById('chatShellMeta');
    chatDom.searchInput = document.getElementById('userSearchInputDefault');
    chatDom.searchResults = document.getElementById('searchResultsDefault');
    chatDom.searchEmptyState = document.getElementById('searchEmptyStateDefault');
    chatDom.conversationList = document.getElementById('conversationListDefault');
    chatDom.chatWindowTitle = document.getElementById('chatWindowTitleDefault');
    chatDom.chatWindowSub = document.getElementById('chatWindowSubDefault');
    chatDom.chatWindowEmpty = document.getElementById('chatWindowEmptyDefault');
    chatDom.chatMessages = document.getElementById('chatMessagesDefault');
    chatDom.chatForm = document.getElementById('chatFormDefault');
    chatDom.chatInput = document.getElementById('chatInputDefault');
    chatDom.chatSendButton = document.getElementById('chatSendButtonDefault');
    chatDom.userName = document.getElementById('userName');
    chatDom.profileAvatar = document.getElementById('profileAvatar');
    chatDom.profileEntry = document.getElementById('profileEntry');
  }

  // Hide chat input form until a conversation is selected
  if (chatDom.chatForm) {
    try { chatDom.chatForm.style.display = 'none'; } catch (e) {}
  }

  const token = localStorage.getItem('token');
  if (!token) {
    setShellMeta('Please log in to use chat. Redirecting…');
    setTimeout(() => {
      window.location.href = '../../login.html';
    }, 800);
    return;
  }

  const user = await ensureCurrentUser();
  if (!user) return;

  hydrateHeaderProfile();
  const role = user.role;
  if (role === 'student') {
    setShellMeta('Signed in as Student. You can chat directly with teachers.');
    if (chatDom.profileEntry) {
      chatDom.profileEntry.addEventListener('click', () => {
        window.location.href = '../student/student-profile-improved.html';
      });
    }
  } else if (role === 'teacher') {
    setShellMeta('Signed in as Teacher. You can chat directly with students.');
    if (chatDom.profileEntry) {
      chatDom.profileEntry.addEventListener('click', () => {
        window.location.href = '../teacher/teacher-profile-improved.html';
      });
    }
  } else if (role === 'admin') {
    setShellMeta('Signed in as Admin. You can chat with teachers and students.');
    if (chatDom.profileEntry) {
      chatDom.profileEntry.addEventListener('click', () => {
        window.location.href = '../admin/admin-dashboard.html';
      });
    }
  } else {
    setShellMeta('Signed in user cannot use this chat. Only students, teachers, and admins are allowed.');
  }

  if (chatDom.searchInput) {
    chatDom.searchInput.addEventListener('input', handleSearchInput);
  }

  initChatForm();
  await ensureClassRooms();
  await loadConversations();
  initSocket();
}

document.addEventListener('DOMContentLoaded', initChatPage);
