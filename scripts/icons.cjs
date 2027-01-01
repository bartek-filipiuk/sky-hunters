const icons = require('lucide');
const fs=require("node:fs");
let names='Earth Globe Images Trophy Volume2 VolumeX Settings Settings2 CircleHelp Map MapPinned MapPinPlus MapPin Moon MoonStar Sun SunMedium SunMoon Sunset Sunrise Mountain Snowflake Timer Clock Clock3 Aperture Camera Image Plus Minus LocateFixed Crosshair Locate Layers Layers3 Bookmark X Maximize Minimize Expand Shrink Play Pause RotateCcw Repeat Download Trash2 Share2 ChevronLeft ChevronRight ChevronDown ChevronUp List Info Check CheckCheck CircleCheck CircleDot MousePointer2 Mouse Compass MountainSnow Eye EyeOff Telescope Sparkles Sparkle Star Stars CloudSun Zap Scan Focus Hand ScanLine Move MoveHorizontal ZoomIn ZoomOut Target Video Waves Navigation Binoculars Radio Users User UserRound PenLine Pencil Ellipsis Flag Medal GalleryHorizontalEnd Copy ExternalLink RefreshCcw Keyboard SwitchCamera ArrowLeftRight SlidersHorizontal ChartNoAxesColumn Grid3X3 ImagePlus Trash TimerReset Lightbulb MapPinCheck Globe2 Orbit MousePointerClick CirclePlay CirclePause ChevronFirst Album Film BookOpen BookImage RotateCw CircleX Award Footprints Link2 Radar SunDim SunSnow ScanEye Wind Fullscreen CameraOff Sliders'.split(' ');
const defs=names.map(name=>{
 let content=icons[name]; if(!content){console.error(name);return '';}
 let children=content.map(([tag,atts])=>'<'+tag+' '+Object.entries(atts).filter(([a])=>a!=='key').map(([a,b])=>a+'="'+b+'"').join(' ')+' />').join('');
 return '<symbol viewBox="0 0 24 24" id="i'+name+'">'+children+'</symbol>'
}).join('');
fs.writeFileSync('dist/vendor/icons.svg','<svg xmlns="http://www.w3.org/2000/svg">'+defs+'</svg>')
