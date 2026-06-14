@echo off
title LINAB - Dev Server
cls
echo ============================================
echo   LINAB - Ligue Nationale de Basketball
echo         du Gabon
echo   Demarrage rapide
echo ============================================
echo.

:: Vérifier node_modules
if not exist "node_modules" (
    echo [ATTENTION] node_modules introuvable.
    echo Lancez d'abord setup.bat pour installer les dependances.
    echo.
    choice /C OC /M "Lancer npm install maintenant ?"
    if errorlevel 2 exit /b 1
    call npm install
    if %ERRORLEVEL% neq 0 (
        echo [ERREUR] Echec de l'installation.
        pause
        exit /b 1
    )
)

:: Démarrer le serveur
echo Demarrage du serveur de developpement...
echo.
echo Accedez a l'application : http://localhost:3000
echo Appuyez sur Ctrl+C pour arreter.
echo ============================================
echo.

call npm run dev

pause
