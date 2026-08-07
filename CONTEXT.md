# StoryForge

A story game for children. A child answers a few questions, and a linear story is
written for them one Scene at a time as they make choices, moving forward until
they reach an Ending. The story is read as a book.

## Language

### The story

**Adventure**:
One child's run through a category, from the opening questions to wherever they
have read to. Holds the scenes written so far, the answers given, and the position.
_Avoid_: Session, playthrough, game

**Scene**:
One unit of story, 90–140 words, ending either in choices or in an ending.
The smallest thing the child reads as a whole.
_Avoid_: Node, passage, chapter, page

**Choice**:
One option offered at the end of a scene, which the child may take to continue the
adventure. Includes options the child writes themselves.
_Avoid_: Suggestion, option, branch

**Ending**:
A Scene that offers no choices and completes the Adventure.
_Avoid_: Conclusion, finish

**Active Path**:
The sequence of scenes from the opening scene to the scene the child is currently
on. Never extends past the current scene — the story ahead does not exist yet.
_Avoid_: History, trail, breadcrumb

**Your Story So Far**:
The panel beside the book listing the Active Path, one row per Scene in reading
order. A tracker, not a control: rows are not interactive, and nothing in the
panel can jump the child back, remove a Scene, or restore an alternate path.
Rereading happens by turning the book's pages, not by picking from this panel.
_Avoid_: Story Paths, map, tree, history panel

**Sparkle**:
The narrator's name: the voice the app uses when it speaks to the child about the
story itself rather than about the interface. A name in copy only — Sparkle is not
a visual mascot and is never drawn on any surface.

### The book

**Leaf**:
One physical page of the book. Distinct from a Scene: a leaf may hold a scene, the
cover, or a scene's choices. Counting leaves and counting scenes give different
numbers, and the page counter shown to the child counts scenes.
_Avoid_: Page (ambiguous — it means both a leaf and a scene's position)

**Spread**:
The leaves on display together. Above the tablet breakpoint a spread is two leaves;
below it, one.
_Avoid_: View, pair, opening

**Cover**:
The first leaf, carrying the story's title and who it stars. Shown alone, never
paired with a scene.
_Avoid_: Title page, front matter

**Choices Page**:
The leaf facing a scene, carrying that scene's choices — or, while the next scene
is being written, that state, or, at an ending, that the path is finished. Exists
only where a spread holds two leaves.
_Avoid_: Recto, right page, action page

**Paper**:
The cream surface the story is printed on, and the book's alone. Everything outside
the book sits on the app's blue canvas instead.
_Avoid_: Card, sheet, background
