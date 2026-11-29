/* config — constants, storage keys, node types */
 const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
 const STORAGE="mindflow-projects-v3";
 const OLD_STORAGE="mindflow-vision-v1";
 const SESSION_STORAGE="mindflow-session-v1";
 const FOLDERS_STORAGE="spindle-folders-v1";
 const ROUTE_STORAGE="spindle-route-v1";
 const SIDE_COMPACT_STORAGE="spindle-side-compact-v1";
 const THEME_STORAGE="spindle-theme-v1";
 const PROJECT_DB="spindle-projects-v1";
 const PROJECT_STORE="projects";
 const MAX_IMAGES_PER_NODE=4;
 const GOOGLE_CLIENT_ID="930958232235-3tvned2ntod89k6q1m8kvefhham31lhd.apps.googleusercontent.com";
 const MAX_PROJECTS_PER_FOLDER=20;
 const TYPES={
   idea:{label:"Идея",enLabel:"Idea",color:"#9b67ff"},
   note:{label:"Заметка",enLabel:"Note",color:"#53d29a"},
   task:{label:"Задача",enLabel:"Task",color:"#ff9b52"},
   project:{label:"Проект",enLabel:"Project",color:"#62aaff"},
   person:{label:"Человек",enLabel:"Person",color:"#ed77ff"}
 };
 const EDGE_KINDS=["related","requires","solves","inspired by","depends on"];
 const LANG_KEY="spindle-lang";
