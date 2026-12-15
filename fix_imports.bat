@echo off
cd /d "C:\VerifyHomeApp\app"

REM Fix chat screen imports
powershell -Command "(Get-Content 'screens\chat\ChatListScreen.tsx') -replace 'from ''../../services/ChatService''', 'from ''../../shared/services/MockServices''' | Set-Content 'screens\chat\ChatListScreen.tsx'"
powershell -Command "(Get-Content 'screens\chat\ChatListScreen.tsx') -replace 'from ''../../services/ChatRealtimeService''', 'from ''../../shared/services/MockServices''' | Set-Content 'screens\chat\ChatListScreen.tsx'"
powershell -Command "(Get-Content 'screens\chat\ChatListScreen.tsx') -replace 'from ''../../services/FeatureFlagService''', 'from ''../../shared/services/FeatureFlagService''' | Set-Content 'screens\chat\ChatListScreen.tsx'"

powershell -Command "(Get-Content 'screens\chat\ChatRoomScreen.tsx') -replace 'from ''../../services/ChatService''', 'from ''../../shared/services/MockServices''' | Set-Content 'screens\chat\ChatRoomScreen.tsx'"
powershell -Command "(Get-Content 'screens\chat\ChatRoomScreen.tsx') -replace 'from ''../../services/ChatRealtimeService''', 'from ''../../shared/services/MockServices''' | Set-Content 'screens\chat\ChatRoomScreen.tsx'"

powershell -Command "(Get-Content 'screens\chat\CreateGroupChatModal.tsx') -replace 'from ''../../services/ChatService''', 'from ''../../shared/services/MockServices''' | Set-Content 'screens\chat\CreateGroupChatModal.tsx'"

powershell -Command "(Get-Content 'screens\call\ScheduleCallScreen.tsx') -replace 'from ''../../services/CallService''', 'from ''../../shared/services/MockServices''' | Set-Content 'screens\call\ScheduleCallScreen.tsx'"

REM Fix component imports
powershell -Command "(Get-Content 'components\call\EnhancedCallControls.tsx') -replace 'from ''../../services/CallEnhancementService''', 'from ''../../shared/services/MockServices''' | Set-Content 'components\call\EnhancedCallControls.tsx'"
powershell -Command "(Get-Content 'components\call\EnhancedCallControls.tsx') -replace 'from ''../../services/FeatureFlagService''', 'from ''../../shared/services/FeatureFlagService''' | Set-Content 'components\call\EnhancedCallControls.tsx'"

powershell -Command "(Get-Content 'components\chat\ChatEntryComponents.tsx') -replace 'from ''../../services/ChatEntryService''', 'from ''../../shared/services/MockServices''' | Set-Content 'components\chat\ChatEntryComponents.tsx'"
powershell -Command "(Get-Content 'components\chat\ChatEntryComponents.tsx') -replace 'from ''../../services/CallService''', 'from ''../../shared/services/MockServices''' | Set-Content 'components\chat\ChatEntryComponents.tsx'"

echo Import fixes completed