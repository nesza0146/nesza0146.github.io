import {cpSync,rmSync,writeFileSync} from "node:fs"
// Only replace generated Next assets. Keep source files and previous media.
rmSync("_next",{recursive:true,force:true})
cpSync("out",".",{recursive:true,force:true})
writeFileSync(".nojekyll","")
