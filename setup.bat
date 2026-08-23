@echo off
title LINAB - Setup
cls
echo ============================================
echo   LINAB - Ligue Nationale de Basketball
echo         du Gabon
echo   Configuration initiale
echo ============================================
echo.

:: Configuration PostgreSQL
set PGPASSWORD=elitebook
set DATABASE_URL=postgresql://postgres:elitebook@localhost:5432/linab

:: Vérifier Node.js
where node >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [ERREUR] Node.js n'est pas installe.
    echo Telechargez-le sur https://nodejs.org
    pause
    exit /b 1
)
echo [OK] Node.js trouve

:: Vérifier npm
where npm >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [ERREUR] npm n'est pas installe.
    pause
    exit /b 1
)
echo [OK] npm trouve

:: Créer la base de données si elle n'existe pas
echo.
echo [1/6] Verification de la base de donnees...
where psql >nul 2>nul
if %ERRORLEVEL% equ 0 (
    psql -U postgres -h localhost -tc "SELECT 1 FROM pg_database WHERE datname = 'linab'" | findstr /C:"1" >nul
    if errorlevel 1 (
        echo Creation de la base 'linab'...
        psql -U postgres -h localhost -c "CREATE DATABASE linab;"
    ) else (
        echo [OK] Base 'linab' existe deja
    )
) else (
    echo [ATTENTION] psql non trouve. Assurez-vous que la base 'linab' existe.
)

:: Installer les dépendances
echo.
echo [2/6] Installation des dependances npm...
call npm install
if %ERRORLEVEL% neq 0 (
    echo [ERREUR] Echec de l'installation npm.
    pause
    exit /b 1
)
echo [OK] Dependances installees

:: Générer Prisma client
echo.
echo [3/6] Generation du client Prisma...
call npx prisma generate
if %ERRORLEVEL% neq 0 (
    echo [ERREUR] Echec de la generation Prisma.
    pause
    exit /b 1
)
echo [OK] Client Prisma genere

:: Pousser le schéma
echo.
echo [4/6] Mise a jour de la base de donnees...
call npx prisma db push --url="%DATABASE_URL%"
if %ERRORLEVEL% neq 0 (
    echo [ERREUR] Echec de la mise a jour de la base.
    pause
    exit /b 1
)
echo [OK] Base de donnees mise a jour

:: Seed
echo.
echo [5/6] Insertion des donnees de demo...
call npm run seed
if %ERRORLEVEL% neq 0 (
    echo [ATTENTION] Le seed a echoue.
) else (
    echo [OK] Donnees de demo inserees
)

echo.
echo ============================================
echo   Configuration terminee avec succes !
echo ============================================
echo.
echo [6/6] Demarrage du serveur de developpement...
echo.
echo Accedez a l'application : http://localhost:3000
echo.
echo Comptes de demo (mot de passe: admin123) :
echo   Admin Technique:  admin@linab.ga
echo   SG:               sg@linab.ga
echo   President:        president@linab.ga
echo   Province:         admin@est.province.ga
echo   Club:             admin@est.001.club.ga
echo   Tresorier:        tresorier@linab.ga
echo.
echo Appuyez sur Ctrl+C pour arreter le serveur.
echo ============================================
echo.

call npm run dev

pause
