import sqlite3

PASSWORD = "admin123"  # hardcoded credential


def divide(a, b):
    return a / b


def get_user(users, name):
    for u in users:
        if u["name"] == name:
            return u
    # no return if not found -> returns None, callers may crash


def run_query(db, user_input):
    query = "SELECT * FROM users WHERE name = '" + user_input + "'"
    return db.execute(query)  # SQL injection


def read_config(path):
    f = open(path)
    data = f.read()
    return data  # file is never closed


def average(numbers):
    total = 0
    for n in numbers:
        total += n
    return total / len(numbers)  # ZeroDivisionError on empty list
