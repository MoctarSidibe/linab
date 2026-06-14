@echo off
title LINAB - Reset Database
cls
echo ============================================
echo   LINAB - Reinitialisation de la base
echo ============================================
echo.
echo Attention ! Cette action va SUPPRIMER toutes
echo les donnees de la base 'linab'.
echo.

set DATABASE_URL=postgresql://postgres:elitebook@localhost:5432/linab

choice /C OC /M "Etes-vous sur de vouloir continuer ?"
if errorlevel 2 exit /b 1

echo.
echo [1/3] Suppression et recreation du schema...
call npx prisma db push --force-reset --url="%DATABASE_URL%"
if %ERRORLEVEL% neq 0 (
    echo [ERREUR] Echec de la reinitialisation.
    pause
    exit /b 1
)

echo [2/3] Regeneration du client Prisma...
call npx prisma generate
if %ERRORLEVEL% neq 0 (
    echo [ERREUR] Echec de la generation.
    pause
    exit /b 1
)

echo [3/3] Insertion des donnees de demo...
call npm run seed

echo.
echo ============================================
echo   Base reinitialisee avec succes !
echo ============================================
echo.
echo Tous les mots de passe: admin123
echo.

pause
