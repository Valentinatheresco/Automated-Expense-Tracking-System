# AETRS Backend - Flask API with MySQL
from flask import Flask, request, jsonify
from flask_cors import CORS
import mysql.connector
from mysql.connector import Error
import bcrypt
import jwt
from datetime import datetime, timedelta
from functools import wraps
import os

app = Flask(__name__)
CORS(app)

# Database Configuration
DB_SERVER_CONFIG = {
    'host': 'localhost',
    'port': 3306,
    'user': 'root',
    'password': 'root'
}

DB_CONFIG = {
    'host': 'localhost',
    'port': 3306,
    'user': 'root',
    'password': 'root',
    'database': 'aetrs_db'
}

# App Configuration
app.config['SECRET_KEY'] = '###'
app.config['JWT_EXPIRATION_HOURS'] = 24

# DATABASE FUNCTIONS

def get_db_connection():
    """Create and return a database connection"""
    try:
        connection = mysql.connector.connect(**DB_CONFIG)
        return connection
    except Error as e:
        print(f"Error connecting to MySQL: {e}")
        return None

def create_database():
    """Create the database if it doesn't exist"""
    try:
        connection = mysql.connector.connect(**DB_SERVER_CONFIG)
        cursor = connection.cursor()
        cursor.execute("CREATE DATABASE IF NOT EXISTS aetrs_db")
        print("✓ Database 'aetrs_db' ensured.")
        cursor.close()
        connection.close()
    except Error as e:
        print(f"✗ Error creating database: {e}")

def create_tables():
    """Create all necessary tables"""
    connection = get_db_connection()
    if not connection:
        print("✗ Failed to connect to database")
        return
    
    cursor = connection.cursor()
    
    try:
        # Associations table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS associations (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                registration_number VARCHAR(100),
                academic_year VARCHAR(20),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        # Users table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                role ENUM('President', 'Treasurer', 'Financial Secretary', 'Member', 'Auditor') DEFAULT 'Member',
                association_id INT,
                status ENUM('Active', 'Inactive') DEFAULT 'Active',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE SET NULL
            )
        """)
        
        # Budgets table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS budgets (
                id INT AUTO_INCREMENT PRIMARY KEY,
                association_id INT NOT NULL,
                category VARCHAR(100) NOT NULL,
                allocated_amount DECIMAL(12, 2) NOT NULL,
                spent_amount DECIMAL(12, 2) DEFAULT 0,
                fiscal_year VARCHAR(20) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE,
                UNIQUE KEY unique_budget (association_id, category, fiscal_year)
            )
        """)
        
        # Expenses table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS expenses (
                id INT AUTO_INCREMENT PRIMARY KEY,
                association_id INT NOT NULL,
                user_id INT NOT NULL,
                category VARCHAR(100) NOT NULL,
                amount DECIMAL(12, 2) NOT NULL,
                date DATE NOT NULL,
                description TEXT,
                status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending',
                receipt_path VARCHAR(255),
                approved_by INT,
                approved_at TIMESTAMP NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL
            )
        """)
        
        # Receipts table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS receipts (
                id INT AUTO_INCREMENT PRIMARY KEY,
                expense_id INT NOT NULL,
                file_path VARCHAR(255) NOT NULL,
                file_name VARCHAR(255) NOT NULL,
                upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE CASCADE
            )
        """)
        
        # Approvals table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS approvals (
                id INT AUTO_INCREMENT PRIMARY KEY,
                expense_id INT NOT NULL,
                approver_id INT NOT NULL,
                status ENUM('Approved', 'Rejected') NOT NULL,
                comments TEXT,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE CASCADE,
                FOREIGN KEY (approver_id) REFERENCES users(id) ON DELETE CASCADE
            )
        """)
        
        # Audit logs table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS audit_logs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT NOT NULL,
                action VARCHAR(255) NOT NULL,
                table_affected VARCHAR(100),
                record_id INT,
                details TEXT,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
            )
        """)
        
        connection.commit()
        print("✓ Database tables created successfully!")
        
    except Error as e:
        print(f"✗ Error creating tables: {e}")
    finally:
        cursor.close()
        connection.close()

# DECORATORS

def token_required(f):
    """JWT Token Authentication Decorator"""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization')

        if not token:
            return jsonify({'message': 'Token is missing!'}), 401

        try:
            # Remove 'Bearer ' prefix
            token = token.split(' ')[1] if ' ' in token else token
            
            # Decode JWT token
            data = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
            current_user_id = data['user_id']

            # Get user role from database
            connection = get_db_connection()
            if not connection:
                return jsonify({'message': 'Database connection failed'}), 500
                
            cursor = connection.cursor(dictionary=True)
            cursor.execute("SELECT role, association_id FROM users WHERE id = %s", (current_user_id,))
            user = cursor.fetchone()
            cursor.close()
            connection.close()

            if not user:
                return jsonify({'message': 'User not found'}), 401

            current_user_role = user['role']

        except jwt.ExpiredSignatureError:
            return jsonify({'message': 'Token has expired!'}), 401
        except jwt.InvalidTokenError:
            return jsonify({'message': 'Token is invalid!'}), 401
        except Exception as e:
            return jsonify({'message': f'Authentication error: {str(e)}'}), 401

        return f(current_user_id, current_user_role, *args, **kwargs)

    return decorated

def roles_required(allowed_roles):
    """Role-Based Access Control Decorator"""
    def decorator(f):
        @wraps(f)
        def wrapper(user_id, user_role, *args, **kwargs):
            if user_role not in allowed_roles:
                return jsonify({'message': 'Access denied: insufficient permissions'}), 403
            return f(user_id, user_role, *args, **kwargs)
        return wrapper
    return decorator

# API ENDPOINTS - AUTHENTICATION

@app.route('/api/register', methods=['POST'])
def register():
    """User Registration"""
    data = request.get_json()
    
    name = data.get('name')
    email = data.get('email')
    password = data.get('password')
    role = data.get('role', 'Member')
    association_id = data.get('association_id')
    
    if not all([name, email, password]):
        return jsonify({'message': 'Missing required fields'}), 400
    
    # Hash password
    hashed_password = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())
    
    connection = get_db_connection()
    if not connection:
        return jsonify({'message': 'Database connection failed'}), 500
    
    try:
        cursor = connection.cursor()
        cursor.execute(
            "INSERT INTO users (name, email, password, role, association_id) VALUES (%s, %s, %s, %s, %s)",
            (name, email, hashed_password, role, association_id)
        )
        connection.commit()
        
        user_id = cursor.lastrowid
        
        # Log the action
        cursor.execute(
            "INSERT INTO audit_logs (user_id, action, table_affected, record_id) VALUES (%s, %s, %s, %s)",
            (user_id, 'User Registration', 'users', user_id)
        )
        connection.commit()
        
        return jsonify({'message': 'User registered successfully!', 'user_id': user_id}), 201
        
    except mysql.connector.IntegrityError:
        return jsonify({'message': 'Email already exists'}), 409
    except Error as e:
        return jsonify({'message': f'Error: {str(e)}'}), 500
    finally:
        cursor.close()
        connection.close()

@app.route('/api/login', methods=['POST'])
def login():
    """User Login"""
    data = request.get_json()
    
    email = data.get('email')
    password = data.get('password')
    
    if not all([email, password]):
        return jsonify({'message': 'Missing credentials'}), 400
    
    connection = get_db_connection()
    if not connection:
        return jsonify({'message': 'Database connection failed'}), 500
    
    cursor = connection.cursor(dictionary=True)
    cursor.execute("SELECT * FROM users WHERE email = %s AND status = 'Active'", (email,))
    user = cursor.fetchone()
    
    if user and bcrypt.checkpw(password.encode('utf-8'), user['password'].encode('utf-8')):
        # Generate JWT token
        token = jwt.encode({
            'user_id': user['id'],
            'email': user['email'],
            'role': user['role'],
            'exp': datetime.utcnow() + timedelta(hours=app.config['JWT_EXPIRATION_HOURS'])
        }, app.config['SECRET_KEY'], algorithm='HS256')
        
        # Log the action
        cursor.execute(
            "INSERT INTO audit_logs (user_id, action) VALUES (%s, %s)",
            (user['id'], 'User Login')
        )
        connection.commit()
        
        cursor.close()
        connection.close()
        
        return jsonify({
            'message': 'Login successful!',
            'token': token,
            'user': {
                'id': user['id'],
                'name': user['name'],
                'email': user['email'],
                'role': user['role'],
                'association_id': user['association_id']
            }
        }), 200
    
    cursor.close()
    connection.close()
    return jsonify({'message': 'Invalid credentials'}), 401

# API ENDPOINTS - EXPENSES

@app.route('/api/expenses', methods=['GET'])
@token_required
def get_expenses(current_user_id, current_user_role):
    """Get all expenses for user's association"""
    connection = get_db_connection()
    if not connection:
        return jsonify({'message': 'Database connection failed'}), 500
    
    cursor = connection.cursor(dictionary=True)
    
    # Get user's association
    cursor.execute("SELECT association_id FROM users WHERE id = %s", (current_user_id,))
    user = cursor.fetchone()
    
    if not user or not user['association_id']:
        cursor.close()
        connection.close()
        return jsonify({'message': 'User association not found'}), 404
    
    association_id = user['association_id']
    
    cursor.execute("""
        SELECT e.*, u.name as created_by 
        FROM expenses e 
        JOIN users u ON e.user_id = u.id 
        WHERE e.association_id = %s 
        ORDER BY e.date DESC, e.created_at DESC
    """, (association_id,))
    
    expenses = cursor.fetchall()
    cursor.close()
    connection.close()
    
    return jsonify(expenses), 200

@app.route('/api/expenses', methods=['POST'])
@token_required
def create_expense(current_user_id, current_user_role):
    """Create a new expense"""
    data = request.get_json()
    
    category = data.get('category')
    amount = data.get('amount')
    date = data.get('date')
    description = data.get('description')
    
    if not all([category, amount, date, description]):
        return jsonify({'message': 'Missing required fields'}), 400
    
    try:
        amount = float(amount)
        if amount <= 0:
            return jsonify({'message': 'Amount must be greater than zero'}), 400
    except ValueError:
        return jsonify({'message': 'Invalid amount'}), 400
    
    connection = get_db_connection()
    if not connection:
        return jsonify({'message': 'Database connection failed'}), 500
    
    try:
        cursor = connection.cursor()
        
        # Get user's association
        cursor.execute("SELECT association_id FROM users WHERE id = %s", (current_user_id,))
        user = cursor.fetchone()
        
        if not user or not user[0]:
            return jsonify({'message': 'User association not found'}), 404
        
        association_id = user[0]
        
        # Insert expense
        cursor.execute("""
            INSERT INTO expenses (association_id, user_id, category, amount, date, description)
            VALUES (%s, %s, %s, %s, %s, %s)
        """, (association_id, current_user_id, category, amount, date, description))
        
        expense_id = cursor.lastrowid
        connection.commit()
        
        # Log the action
        cursor.execute(
            "INSERT INTO audit_logs (user_id, action, table_affected, record_id, details) VALUES (%s, %s, %s, %s, %s)",
            (current_user_id, 'Expense Created', 'expenses', expense_id, f'Amount: {amount}, Category: {category}')
        )
        connection.commit()
        
        return jsonify({'message': 'Expense created successfully!', 'expense_id': expense_id}), 201
        
    except Error as e:
        return jsonify({'message': f'Error: {str(e)}'}), 500
    finally:
        cursor.close()
        connection.close()

@app.route('/api/expenses/<int:expense_id>/approve', methods=['PUT'])
@token_required
@roles_required(['President', 'Treasurer', 'Financial Secretary'])
def approve_expense(current_user_id, current_user_role, expense_id):
    """Approve or reject an expense"""
    data = request.get_json()
    status = data.get('status')
    comments = data.get('comments', '')
    
    if status not in ['Approved', 'Rejected']:
        return jsonify({'message': 'Invalid status. Must be Approved or Rejected'}), 400
    
    connection = get_db_connection()
    if not connection:
        return jsonify({'message': 'Database connection failed'}), 500
    
    try:
        cursor = connection.cursor()
        
        # Get expense info
        cursor.execute("SELECT category, amount, association_id, status FROM expenses WHERE id = %s", (expense_id,))
        expense = cursor.fetchone()

        if not expense:
            return jsonify({'message': 'Expense not found'}), 404
        
        if expense[3] != 'Pending':
            return jsonify({'message': f'Expense already {expense[3].lower()}'}), 400
        
        # Check budget before approving
        if status == 'Approved':
            cursor.execute("""
                SELECT allocated_amount, spent_amount 
                FROM budgets 
                WHERE category = %s AND association_id = %s
            """, (expense[0], expense[2]))

            budget = cursor.fetchone()

            if not budget:
                return jsonify({'message': 'No budget found for this category'}), 400

            allocated, spent = budget

            if spent + expense[1] > allocated:
                return jsonify({'message': f'Budget exceeded. Available: {allocated - spent}, Requested: {expense[1]}'}), 400

        # Update expense status
        cursor.execute(
            "UPDATE expenses SET status = %s, approved_by = %s, approved_at = NOW() WHERE id = %s",
            (status, current_user_id, expense_id)
        )
        
        # Insert approval record
        cursor.execute(
            "INSERT INTO approvals (expense_id, approver_id, status, comments) VALUES (%s, %s, %s, %s)",
            (expense_id, current_user_id, status, comments)
        )
        
        # If approved, update budget spent amount
        if status == 'Approved':
            cursor.execute("""
                UPDATE budgets 
                SET spent_amount = spent_amount + %s 
                WHERE category = %s AND association_id = %s
            """, (expense[1], expense[0], expense[2]))
        
        connection.commit()
        
        # Log the action
        cursor.execute(
            "INSERT INTO audit_logs (user_id, action, table_affected, record_id, details) VALUES (%s, %s, %s, %s, %s)",
            (current_user_id, f'Expense {status}', 'expenses', expense_id, comments)
        )
        connection.commit()
        
        return jsonify({'message': f'Expense {status.lower()} successfully!'}), 200
        
    except Error as e:
        return jsonify({'message': f'Error: {str(e)}'}), 500
    finally:
        cursor.close()
        connection.close()


# API ENDPOINTS - BUDGETS


@app.route('/api/budgets', methods=['GET'])
@token_required
def get_budgets(current_user_id, current_user_role):
    """Get all budgets for user's association"""
    connection = get_db_connection()
    if not connection:
        return jsonify({'message': 'Database connection failed'}), 500
    
    cursor = connection.cursor(dictionary=True)
    
    # Get user's association
    cursor.execute("SELECT association_id FROM users WHERE id = %s", (current_user_id,))
    user = cursor.fetchone()
    
    if not user or not user['association_id']:
        cursor.close()
        connection.close()
        return jsonify({'message': 'User association not found'}), 404
    
    association_id = user['association_id']
    
    cursor.execute("""
        SELECT *, (allocated_amount - spent_amount) as remaining 
        FROM budgets 
        WHERE association_id = %s
        ORDER BY category
    """, (association_id,))
    
    budgets = cursor.fetchall()
    cursor.close()
    connection.close()
    
    return jsonify(budgets), 200

@app.route('/api/budgets', methods=['POST'])
@token_required
@roles_required(['Treasurer', 'President'])
def create_budget(current_user_id, current_user_role):
    """Create a new budget"""
    data = request.get_json()
    
    category = data.get('category')
    allocated_amount = data.get('allocated_amount')
    fiscal_year = data.get('fiscal_year')
    
    if not all([category, allocated_amount, fiscal_year]):
        return jsonify({'message': 'Missing required fields'}), 400
    
    try:
        allocated_amount = float(allocated_amount)
        if allocated_amount <= 0:
            return jsonify({'message': 'Amount must be greater than zero'}), 400
    except ValueError:
        return jsonify({'message': 'Invalid amount'}), 400
    
    connection = get_db_connection()
    if not connection:
        return jsonify({'message': 'Database connection failed'}), 500
    
    try:
        cursor = connection.cursor()
        
        # Get user's association
        cursor.execute("SELECT association_id FROM users WHERE id = %s", (current_user_id,))
        user = cursor.fetchone()
        
        if not user or not user[0]:
            return jsonify({'message': 'User association not found'}), 404
        
        association_id = user[0]
        
        cursor.execute("""
            INSERT INTO budgets (association_id, category, allocated_amount, fiscal_year)
            VALUES (%s, %s, %s, %s)
        """, (association_id, category, allocated_amount, fiscal_year))
        
        budget_id = cursor.lastrowid
        connection.commit()
        
        # Log the action
        cursor.execute(
            "INSERT INTO audit_logs (user_id, action, table_affected, record_id, details) VALUES (%s, %s, %s, %s, %s)",
            (current_user_id, 'Budget Created', 'budgets', budget_id, f'Category: {category}, Amount: {allocated_amount}')
        )
        connection.commit()
        
        return jsonify({'message': 'Budget created successfully!', 'budget_id': budget_id}), 201
        
    except mysql.connector.IntegrityError:
        return jsonify({'message': 'Budget already exists for this category and fiscal year'}), 409
    except Error as e:
        return jsonify({'message': f'Error: {str(e)}'}), 500
    finally:
        cursor.close()
        connection.close()


# API ENDPOINTS - REPORTS & ANALYTICS


@app.route('/api/reports/<report_type>', methods=['GET'])
@token_required
def generate_report(current_user_id, current_user_role, report_type):
    """Generate various types of reports"""
    start_date = request.args.get('start_date')
    end_date = request.args.get('end_date')
    
    connection = get_db_connection()
    if not connection:
        return jsonify({'message': 'Database connection failed'}), 500
    
    cursor = connection.cursor(dictionary=True)
    
    # Get user's association
    cursor.execute("SELECT association_id FROM users WHERE id = %s", (current_user_id,))
    user = cursor.fetchone()
    
    if not user or not user['association_id']:
        cursor.close()
        connection.close()
        return jsonify({'message': 'User association not found'}), 404
    
    association_id = user['association_id']
    
    try:
        if report_type == 'monthly':
            cursor.execute("""
                SELECT category, SUM(amount) as total, COUNT(*) as count
                FROM expenses
                WHERE association_id = %s 
                AND status = 'Approved'
                AND MONTH(date) = MONTH(CURRENT_DATE())
                AND YEAR(date) = YEAR(CURRENT_DATE())
                GROUP BY category
            """, (association_id,))
        
        elif report_type == 'custom' and start_date and end_date:
            cursor.execute("""
                SELECT category, SUM(amount) as total, COUNT(*) as count
                FROM expenses
                WHERE association_id = %s 
                AND status = 'Approved'
                AND date BETWEEN %s AND %s
                GROUP BY category
            """, (association_id, start_date, end_date))
        
        else:
            cursor.close()
            connection.close()
            return jsonify({'message': 'Invalid report type or missing parameters'}), 400
        
        report_data = cursor.fetchall()
        return jsonify(report_data), 200
        
    finally:
        cursor.close()
        connection.close()

@app.route('/api/dashboard/stats', methods=['GET'])
@token_required
def get_dashboard_stats(current_user_id, current_user_role):
    """Get dashboard statistics"""
    connection = get_db_connection()
    if not connection:
        return jsonify({'message': 'Database connection failed'}), 500
    
    cursor = connection.cursor(dictionary=True)
    
    # Get user's association
    cursor.execute("SELECT association_id FROM users WHERE id = %s", (current_user_id,))
    user = cursor.fetchone()
    
    if not user or not user['association_id']:
        cursor.close()
        connection.close()
        return jsonify({'message': 'User association not found'}), 404
    
    association_id = user['association_id']
    
    # Total budget
    cursor.execute("SELECT COALESCE(SUM(allocated_amount), 0) as total_budget FROM budgets WHERE association_id = %s", (association_id,))
    total_budget = cursor.fetchone()['total_budget']
    
    # Total spent
    cursor.execute("SELECT COALESCE(SUM(amount), 0) as total_spent FROM expenses WHERE association_id = %s AND status = 'Approved'", (association_id,))
    total_spent = cursor.fetchone()['total_spent']
    
    # Pending approvals
    cursor.execute("SELECT COUNT(*) as pending FROM expenses WHERE association_id = %s AND status = 'Pending'", (association_id,))
    pending = cursor.fetchone()['pending']
    
    cursor.close()
    connection.close()
    
    return jsonify({
        'total_budget': float(total_budget),
        'total_spent': float(total_spent),
        'remaining': float(total_budget - total_spent),
        'pending_approvals': pending
    }), 200

# API ENDPOINTS - ASSOCIATIONS & AUDIT

@app.route('/api/associations', methods=['GET'])
def get_associations():
    """Get all associations"""
    connection = get_db_connection()
    if not connection:
        return jsonify({'message': 'Database connection failed'}), 500
    
    cursor = connection.cursor(dictionary=True)
    cursor.execute("SELECT id, name, registration_number, academic_year FROM associations ORDER BY name")
    associations = cursor.fetchall()
    cursor.close()
    connection.close()
    
    return jsonify(associations), 200

@app.route('/api/audit-logs', methods=['GET'])
@token_required
@roles_required(['Auditor', 'President'])
def get_audit_logs(current_user_id, current_user_role):
    """Get audit logs (Auditor/President only)"""
    connection = get_db_connection()
    if not connection:
        return jsonify({'message': 'Database connection failed'}), 500
    
    cursor = connection.cursor(dictionary=True)
    cursor.execute("""
        SELECT al.*, u.name as user_name
        FROM audit_logs al
        JOIN users u ON al.user_id = u.id
        ORDER BY al.timestamp DESC
        LIMIT 100
    """)
    
    logs = cursor.fetchall()
    cursor.close()
    connection.close()
    
    return jsonify(logs), 200

# API ENDPOINTS - UTILITY

@app.route('/api/init-db', methods=['GET'])
def init_database():
    """Initialize database tables"""
    create_tables()
    return jsonify({'message': 'Database initialized successfully!'}), 200

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    connection = get_db_connection()
    if connection:
        connection.close()
        return jsonify({'status': 'healthy', 'database': 'connected'}), 200
    return jsonify({'status': 'unhealthy', 'database': 'disconnected'}), 500



if __name__ == '__main__':
    print("=" * 50)
    print("Starting AETRS Backend Server...")
    print("=" * 50)
    
    create_database()
    create_tables()
    
    print("=" * 50)
    print("✓ Backend is ready!")
    print("📡 Running on http://localhost:5000")
    print("=" * 50)
    
    app.run(debug=True, host='0.0.0.0', port=5000)


