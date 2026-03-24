# Архитектура проекта

## UML Диаграмма

```mermaid
classDiagram
    class GameEngine {
        +Phaser.Game config
        +init()
    }
    class GameScene {
        +board: Array
        +currentPlayer: String
        +gameOver: Boolean
        +create()
        +update()
        +checkWinner(): Object
        +aiMove()
        +handleGameOver(winner, winningLine)
        +drawWinLine(line, color)
        +resetGame()
    }
    class RewardManager {
        +generateReward(): Object
        +applyReward(reward)
    }
    class UILayer {
        +updateStats(credits, wins)
        +showNotification(title, msg, reward)
        +hideNotification()
    }

    GameEngine --> GameScene : инициализирует
    GameScene --|> RewardManager : использует для расчета наград
    GameScene --|> UILayer : обновляет DOM-элементы
    UILayer ..> GameScene : запускает сброс игры через кнопки
```

## Паттерны проектирования
- **Управление состоянием (State Management)**: Централизованное состояние игры в классе Scene.
- **Шаблон, похожий на Наблюдатель (Observer-like Pattern)**: Игровая логика взаимодействует с DOM-интерфейсом через прямые обновления и события.
- **Процедурная генерация (Procedural Generation)**: Редкость наград и их сумма рассчитываются с использованием алгоритма на основе вероятностей.
- **Модульная игровая логика (Modular Game Logic)**: Разделение между движком рендеринга (Phaser) и бизнес-логикой (проверка победы, стратегия хода AI).
