"""
Configuración de la aplicación Flask
Maneja CORS, conexión a base de datos y funciones
"""
import os
import json
from flask import Flask, request, jsonify
from flask_cors import CORS


class DevelopmentConfig:
    """Configuración para desarrollo"""
    DEBUG = True
    
    MYSQL_HOST = os.getenv('DB_HOST', 'localhost')
    MYSQL_USER = os.getenv('DB_USER', 'root')
    MYSQL_PASSWORD = os.getenv('DB_PASS', '')
    MYSQL_DB = os.getenv('DB_NAME', 'handtalk_db')
    MYSQL_CHARSET = 'utf8mb4'


class ProductionConfig:
    """Configuración para producción"""
    DEBUG = False
    
    MYSQL_HOST = os.getenv('DB_HOST', 'localhost')
    MYSQL_USER = os.getenv('DB_USER', 'root')
    MYSQL_PASSWORD = os.getenv('DB_PASS', '')
    MYSQL_DB = os.getenv('DB_NAME', 'handtalk_db')
    MYSQL_CHARSET = 'utf8mb4'


config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig
}



