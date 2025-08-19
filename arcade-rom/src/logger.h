#ifndef LOGGER_H
#define LOGGER_H

#include <iostream>
#include <string>
#include <ctime>

// Log levels
enum LogLevel {
    LOG_DEBUG = 0,
    LOG_INFO,
    LOG_WARNING,
    LOG_ERROR
};

class Logger {
private:
    static LogLevel currentLogLevel;
    static bool enableTimestamp;
    
    static const char* levelToString(LogLevel level) {
        switch (level) {
            case LOG_DEBUG: return "DEBUG";
            case LOG_INFO: return "INFO";
            case LOG_WARNING: return "WARN";
            case LOG_ERROR: return "ERROR";
            default: return "UNKNOWN";
        }
    }
    
    static const char* levelToEmoji(LogLevel level) {
        switch (level) {
            case LOG_DEBUG: return "🔍";
            case LOG_INFO: return "ℹ️ ";
            case LOG_WARNING: return "⚠️ ";
            case LOG_ERROR: return "❌";
            default: return "📝";
        }
    }
    
    static std::string getCurrentTime() {
        if (!enableTimestamp) return "";
        
        time_t now = time(0);
        char timeStr[20];
        strftime(timeStr, sizeof(timeStr), "%H:%M:%S", localtime(&now));
        return std::string("[") + timeStr + "] ";
    }
    
public:
    static void setLogLevel(LogLevel level) {
        currentLogLevel = level;
    }
    
    static void setTimestamp(bool enabled) {
        enableTimestamp = enabled;
    }
    
    static void log(LogLevel level, const std::string& message) {
        if (level < currentLogLevel) return;
        
        std::cout << getCurrentTime() 
                  << levelToEmoji(level) << " " 
                  << levelToString(level) << ": " 
                  << message << std::endl;
    }
    
    static void debug(const std::string& message) {
        log(LOG_DEBUG, message);
    }
    
    static void info(const std::string& message) {
        log(LOG_INFO, message);
    }
    
    static void warning(const std::string& message) {
        log(LOG_WARNING, message);
    }
    
    static void error(const std::string& message) {
        log(LOG_ERROR, message);
    }
    
    // Arcade-specific logging
    static void arcade(const std::string& message) {
        std::cout << getCurrentTime() << "🕹️  ARCADE: " << message << std::endl;
    }
    
    static void pokemon(const std::string& message) {
        std::cout << getCurrentTime() << "🎮 POKEMON: " << message << std::endl;
    }
    
    static void puzzle(const std::string& message) {
        std::cout << getCurrentTime() << "🧩 PUZZLE: " << message << std::endl;
    }
};

// Initialize static members
LogLevel Logger::currentLogLevel = LOG_INFO;
bool Logger::enableTimestamp = true;

// Convenience macros
#define LOG_DEBUG(msg) Logger::debug(msg)
#define LOG_INFO(msg) Logger::info(msg)
#define LOG_WARNING(msg) Logger::warning(msg)
#define LOG_ERROR(msg) Logger::error(msg)
#define LOG_ARCADE(msg) Logger::arcade(msg)
#define LOG_POKEMON(msg) Logger::pokemon(msg)
#define LOG_PUZZLE(msg) Logger::puzzle(msg)

#endif // LOGGER_H
