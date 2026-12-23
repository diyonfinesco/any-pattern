# Records assets/scene.gif for the README.
# Needs vhs (https://github.com/charmbracelet/vhs). From the project folder, run:
#   vhs assets/scene.tape
Output assets/scene.gif

Set Shell "bash"
Set FontSize 20
Set Width 1000
Set Height 400
Set Padding 30
Set Theme "Dracula"
Set TypingSpeed 45ms

Type 'npx any-pattern scene penguin "HI" --say "Ready" --rainbow'
Sleep 400ms
Enter
Sleep 3s

Hide
Type "clear"
Enter
Sleep 300ms
Show

Type 'npx any-pattern scene duck "MY APP" --say "v1.0 is up" --color cyan'
Sleep 400ms
Enter
Sleep 4s
