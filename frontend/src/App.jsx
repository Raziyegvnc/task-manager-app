import { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { LogOut, Plus, Trash2, CheckCircle2, Clock, ListTodo } from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')) || null);
  const [isRegister, setIsRegister] = useState(false);

  // Form State'leri
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [taskTitle, setTaskTitle] = useState('');

  // Görevler
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    if (token) {
      fetchTasks();
    }
  }, [token]);

  // 1. GÖREVLERİ GETİR
  const fetchTasks = async () => {
    try {
      const res = await fetch(`${API_URL}/tasks`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) setTasks(data.tasks);
    } catch (err) {
      console.error('Görevler çekilemedi', err);
    }
  };

  // 2. KAYIT VEYA GİRİŞ İŞLEMİ
  const handleAuth = async (e) => {
    e.preventDefault();
    const endpoint = isRegister ? '/auth/register' : '/auth/login';
    const payload = isRegister ? { name, email, password } : { email, password };

    try {
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success) {
        if (isRegister) {
          alert('Kayıt başarılı! Şimdi giriş yapabilirsiniz.');
          setIsRegister(false);
        } else {
          localStorage.setItem('token', data.token);
          localStorage.setItem('user', JSON.stringify(data.user));
          setToken(data.token);
          setUser(data.user);
        }
      } else {
        alert(data.error);
      }
    } catch (err) {
      alert('İşlem başarısız, backend açık mı?');
    }
  };

  // 3. ÇIKIŞ YAP
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken('');
    setUser(null);
  };

  // 4. YENİ GÖREV EKLE
  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;

    try {
      const res = await fetch(`${API_URL}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title: taskTitle }),
      });
      const data = await res.json();
      if (data.success) {
        setTasks([data.task, ...tasks]);
        setTaskTitle('');
      }
    } catch (err) {
      console.error('Görev eklenemedi', err);
    }
  };

  // 5. GÖREV SİL
  const handleDeleteTask = async (id) => {
    try {
      const res = await fetch(`${API_URL}/tasks/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (data.success) {
        setTasks(tasks.filter((t) => t.id !== id));
      }
    } catch (err) {
      console.error('Görev silinemedi', err);
    }
  };

  // 6. SÜRÜKLE & BIRAK BİTTİĞİNDE DURUMU GÜNCELLE
  const onDragEnd = async (result) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const taskId = Number(draggableId);
    const newStatus = destination.droppableId;

    // Arayüzü anında güncelle (Optimistic Update)
    setTasks((prev) =>
      prev.map((task) => (task.id === taskId ? { ...task, status: newStatus } : task))
    );

    // Backend'e bildir
    try {
      await fetch(`${API_URL}/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });
    } catch (err) {
      console.error('Durum güncellenemedi', err);
      fetchTasks(); // Hata varsa eski hale dönmek için tekrar çek
    }
  };

  // EĞER GİRİŞ YAPILMAMIŞSA: AUTH EKRANI
  if (!token) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h2>{isRegister ? 'Kayıt Ol' : 'Giriş Yap'}</h2>
          <form onSubmit={handleAuth}>
            {isRegister && (
              <div className="input-group">
                <label>Ad Soyad</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}
            <div className="input-group">
              <label>E-Posta</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="input-group">
              <label>Şifre</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn-primary">
              {isRegister ? 'Hesap Oluştur' : 'Giriş Yap'}
            </button>
          </form>
          <div className="toggle-auth" onClick={() => setIsRegister(!isRegister)}>
            {isRegister ? (
              <>Zaten hesabın var mı? <span>Giriş Yap</span></>
            ) : (
              <>Hesabın yok mu? <span>Kayıt Ol</span></>
            )}
          </div>
        </div>
      </div>
    );
  }

  // GİRİŞ YAPILDIYSA: DASHBOARD (PANOLAR)
  const columns = [
    { id: 'TODO', title: 'Yapılacaklar', icon: <ListTodo size={18} color="#38bdf8" /> },
    { id: 'IN_PROGRESS', title: 'Devam Edenler', icon: <Clock size={18} color="#f59e0b" /> },
    { id: 'DONE', title: 'Tamamlandı', icon: <CheckCircle2 size={18} color="#10b981" /> },
  ];

  return (
    <div>
      <nav className="navbar">
        <h2>📋 Task Manager</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <span>Hoş geldin, <strong>{user?.name}</strong></span>
          <button
            onClick={handleLogout}
            style={{
              background: '#ef4444',
              border: 'none',
              padding: '8px 12px',
              borderRadius: '6px',
              color: '#fff',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <LogOut size={16} /> Çıkış
          </button>
        </div>
      </nav>

      <div className="board-container">
        <form onSubmit={handleAddTask} className="add-task-form">
          <input
            type="text"
            placeholder="Yeni bir görev yazın ve Enter'a basın..."
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
          />
          <button type="submit" className="btn-primary" style={{ width: 'auto', marginTop: 0 }}>
            <Plus size={18} /> Ekle
          </button>
        </form>

        <DragDropContext onDragEnd={onDragEnd}>
          <div className="columns">
            {columns.map((col) => (
              <div className="column" key={col.id}>
                <div className="column-title">
                  <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {col.icon} {col.title}
                  </span>
                  <span>
                    {tasks.filter((t) => t.status === col.id).length}
                  </span>
                </div>

                <Droppable droppableId={col.id}>
                  {(provided) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      style={{ minHeight: '300px' }}
                    >
                      {tasks
                        .filter((t) => t.status === col.id)
                        .map((task, index) => (
                          <Draggable key={task.id} draggableId={String(task.id)} index={index}>
                            {(provided) => (
                              <div
                                className="task-card"
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                              >
                                <span>{task.title}</span>
                                <button
                                  className="delete-btn"
                                  onClick={() => handleDeleteTask(task.id)}
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            )}
                          </Draggable>
                        ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            ))}
          </div>
        </DragDropContext>
      </div>
    </div>
  );
}

export default App;