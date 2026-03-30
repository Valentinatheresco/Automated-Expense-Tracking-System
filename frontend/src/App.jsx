// src/App.jsx
import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import Login from './components/Login';
import Register from './components/Register';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './components/Dashboard';
import Expenses from './components/Expenses';
import Budgets from './components/Budgets';
import Reports from './components/Reports';
import Analytics from './components/Analytics';
import ExpenseModal from './components/Expensemodal';

const AppContent = () => {
  const navigate = useNavigate();

  // ----------------- STATE -----------------
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('token'));
  const [currentUser, setCurrentUser] = useState(() => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  });
  const [showRegister, setShowRegister] = useState(false);
  const [associations, setAssociations] = useState([]);
const [loadingAssociations, setLoadingAssociations] = useState(true);

  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [registerData, setRegisterData] = useState({ 
    name: '', 
    email: '', 
    password: '', 
    confirmPassword: '', 
    association: '' 
  });

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [expenses, setExpenses] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [newExpense, setNewExpense] = useState({ 
    date: '', 
    category: '', 
    description: '', 
    amount: '' 
  });

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
  const [monthlyTrend] = useState([
    { month: 'Sep', spent: 8200 },
    { month: 'Oct', spent: 12400 },
    { month: 'Nov', spent: 9800 },
    { month: 'Dec', spent: 6500 },
    { month: 'Jan', spent: 8230 }
  ]);

  // ----------------- EFFECTS -----------------
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (isLoggedIn && token) {
      fetchExpenses(token);
      fetchBudgets(token);
    }
  }, [isLoggedIn]);

  useEffect(() => {
  const fetchAssociations = async () => {
    try {
      console.log("Fetching associations...")
      const res = await fetch('http://localhost:5000/api/associations');
      const data = await res.json();
      console.log("Associations from API:", data);
      setAssociations(data);
    } catch (err) {
      console.error("Associations fetch error:", err);
    } finally {
      setLoadingAssociations(false);
    }
  };

  fetchAssociations();
}, []);


  // ----------------- FETCH DATA -----------------
  const fetchExpenses = async (token) => {
    try {
      const response = await fetch('http://localhost:5000/api/expenses', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (response.ok) {
        setExpenses(data);
      } else {
        console.error('Failed to fetch expenses:', data.message);
      }
    } catch (err) {
      console.error('Fetch expenses error:', err);
    }
  };

  const fetchBudgets = async (token) => {
    try {
      const response = await fetch('http://localhost:5000/api/budgets', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (response.ok) {
        setBudgets(data);
      } else {
        console.error('Failed to fetch budgets:', data.message);
      }
    } catch (err) {
      console.error('Fetch budgets error:', err);
    }
  };

  // ----------------- AUTH -----------------
  const handleLogin = async (e) => {
    e.preventDefault();
    if (!loginData.email || !loginData.password) {
      alert('Please fill all fields');
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginData),
      });
      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        setIsLoggedIn(true);
        setCurrentUser(data.user);
        setLoginData({ email: '', password: '' });
        navigate('/dashboard');
      } else {
        alert(data.message || 'Login failed');
      }
    } catch (err) {
      console.error('Login error:', err);
      alert('Could not log you at this time! Please try again later');
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (registerData.password !== registerData.confirmPassword) {
      alert('Passwords do not match!');
      return;
    }
    if (!registerData.association) {
      alert('Please select an association');
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: registerData.name,
          email: registerData.email,
          password: registerData.password,
          role: 'Member',
          association_id: 1, // You'll need to map association name to ID
        }),
      });

      const data = await response.json();
      if (response.ok) {
        alert(data.message || 'Registration successful! You can now log in.');
        setRegisterData({ name: '', email: '', password: '', confirmPassword: '', association: '' });
        navigate('/login');
      } else {
        alert(data.message || 'Registration failed');
      }
    } catch (err) {
      console.error('Register error:', err);
      alert('Cannot connect to backend. Make sure it is running on port 5000.');
    }
  };

  // ----------------- EXPENSE HANDLER -----------------
  const handleAddExpense = async () => {
    if (!newExpense.date || !newExpense.category || !newExpense.description || !newExpense.amount) {
      alert('Please fill all fields');
      return;
    }

    const amountNum = parseFloat(newExpense.amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      alert('Please enter a valid positive amount');
      return;
    }

    const token = localStorage.getItem('token');
    // TODO: Log user out if they are not logged in with an token
    // then notify them.
    if (!token) {
      alert('You need to be logged in');
      return;
    }

    try {
      const response = await fetch('http://localhost:5000/api/expenses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          category: newExpense.category,
          amount: amountNum,
          date: newExpense.date,
          description: newExpense.description,
        }),
      });

      const data = await response.json();
      if (response.ok) {
        // Refresh expenses from backend
        await fetchExpenses(token);
        await fetchBudgets(token);
        
        setShowExpenseModal(false);
        setNewExpense({ date: '', category: '', description: '', amount: '' });
        alert('Expense added successfully!');
      } else {
        alert(data.message || 'Failed to add expense');
      }
    } catch (err) {
      console.error('Add expense error:', err);
      alert('Cannot connect to backend. Make sure it is running on port 5000.');
    }
  };

  // ----------------- LOGOUT -----------------
  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setIsLoggedIn(false);
      setCurrentUser(null);
      setExpenses([]);
      setBudgets([]);
      navigate('/login');
    }
  };

  // ----------------- CALCULATIONS -----------------
  const totalBudget = budgets.reduce((sum, b) => sum + Number(b.allocated_amount || b.allocated || 0), 0);
  const totalSpent = budgets.reduce((sum, b) => sum + Number(b.spent_amount || b.spent || 0), 0);
  const pendingExpenses = expenses.filter(e => e.status === 'Pending').length;

  // Format budgets for components (handle backend field names)
  const formattedBudgets = budgets.map(b => ({
    category: b.category,
    allocated: Number(b.allocated_amount || b.allocated || 0),
    spent: Number(b.spent_amount || b.spent || 0),
    remaining: Number(b.allocated_amount || b.allocated || 0) - Number(b.spent_amount || b.spent || 0)
  }));

  // ----------------- RENDER -----------------
  return (
    <div className="min-h-screen bg-gray-50 flex">
      {isLoggedIn && (
        <Sidebar 
          sidebarOpen={sidebarOpen} 
          setSidebarOpen={setSidebarOpen} 
          currentUser={currentUser} 
          handleLogout={handleLogout}
        />
      )}

      <div className="flex-1 flex flex-col">
        {isLoggedIn && (
          <Header 
            setSidebarOpen={setSidebarOpen} 
          />
        )}

        <main className={`flex-1 overflow-y-auto ${isLoggedIn ? 'p-4 sm:p-6 lg:p-8' : ''}`}>
          <Routes>
            {/* Public Routes */}
            <Route 
              path="/login" 
              element={
                isLoggedIn ? (
                  <Navigate to="/dashboard" />
                ) : (
                  <Login 
                    loginData={loginData} 
                    setLoginData={setLoginData} 
                    handleLogin={handleLogin}
                    setIsLoggedIn={setIsLoggedIn}
                    setShowRegister={() => navigate('/register')}
                  />
                )
              } 
            />
            
            <Route 
              path="/register" 
              element={
                isLoggedIn ? (
                  <Navigate to="/dashboard" />
                ) : (
                  <Register 
                    registerData={registerData}
  setRegisterData={setRegisterData}
  handleRegister={handleRegister}
  setShowRegister={setShowRegister}
  associations={associations}
  loadingAssociations={loadingAssociations}
                  />
                )
              } 
            />

            {/* Protected Routes */}
            <Route 
              path="/dashboard" 
              element={
                isLoggedIn ? (
                  <Dashboard 
                    budgets={formattedBudgets} 
                    expenses={expenses} 
                    totalBudget={totalBudget} 
                    totalSpent={totalSpent} 
                    pendingExpenses={pendingExpenses} 
                    monthlyTrend={monthlyTrend} 
                    COLORS={COLORS} 
                  />
                ) : (
                  <Navigate to="/login" />
                )
              } 
            />
            
            <Route 
              path="/expenses" 
              element={
                isLoggedIn ? (
                  <Expenses 
                    setShowExpenseModal={setShowExpenseModal} 
                  />
                ) : (
                  <Navigate to="/login" />
                )
              } 
            />
            
            <Route 
              path="/budgets" 
              element={
                isLoggedIn ? (
                  <Budgets />
                ) : (
                  <Navigate to="/login" />
                )
              } 
            />
            
            <Route 
              path="/reports" 
              element={
                isLoggedIn ? <Reports /> : <Navigate to="/login" />
              } 
            />
            
            <Route 
              path="/analytics" 
              element={
                isLoggedIn ? <Analytics /> : <Navigate to="/login" />
              } 
            />

            {/* Default Route */}
            <Route 
              path="/" 
              element={<Navigate to={isLoggedIn ? '/dashboard' : '/login'} />} 
            />
            
            <Route 
              path="*" 
              element={<Navigate to={isLoggedIn ? '/dashboard' : '/login'} />} 
            />
          </Routes>
        </main>
      </div>

      {isLoggedIn && (
        <ExpenseModal
          showExpenseModal={showExpenseModal}
          setShowExpenseModal={setShowExpenseModal}
          newExpense={newExpense}
          setNewExpense={setNewExpense}
          handleAddExpense={handleAddExpense}
          budgets={formattedBudgets}
        />
      )}
    </div>
  );
};

// Wrapper component with Router
const App = () => (
  <Router>
    <AppContent />
  </Router>
);

export default App;