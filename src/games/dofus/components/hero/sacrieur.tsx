import type { HeroProps } from "./types";
import { Boots, Cape, INK, shift } from "./parts";

/**
 * Sacrieur, our own drawing: a fighter who turns the blows taken into strength. Bare arms wrapped in bandages, blood-red marks that run
 * over the skin, a torn war kilt. Nothing here is traced from the game's characters: only the class' colours are shared.
 */
export function Sacrieur({ sex, look, tint, worn }: HeroProps) {
  const [skin, hair, cloth, blood, gold, legs] = look;
  const f = sex === "f";
  const skinLo = shift(skin, -0.24);
  const hairLo = shift(hair, -0.3);
  const hairHi = shift(hair, 0.32);
  const id = `sac-${sex}`;
  const body = f
    ? "M150 202C164 196 178 194 187 186H213C222 194 236 196 250 202C250 222 238 240 230 256C226 270 230 284 238 304C214 314 186 314 162 304C170 284 174 270 170 256C162 240 150 224 150 202Z"
    : "M138 202C152 190 176 186 200 186C224 186 248 190 262 202C266 226 254 250 240 272C236 284 236 294 238 306C214 314 186 314 162 306C164 294 164 284 160 272C146 250 134 226 138 202Z";
  const armL = f
    ? "M160 198C144 198 134 210 126 226C116 242 104 250 92 264C84 276 78 286 78 294L98 304C106 292 114 282 124 272C140 258 154 240 164 222Z"
    : "M150 194C128 192 114 204 108 222C100 240 90 252 80 266C74 278 70 288 70 296L96 306C104 294 112 284 122 274C140 260 154 242 162 220Z";
  const armR = f
    ? "M240 198C256 198 266 208 274 224C284 240 294 248 302 262C306 274 306 284 304 294L282 298C280 286 276 278 268 270C254 258 242 242 236 222Z"
    : "M250 194C272 192 286 204 292 222C302 240 312 250 320 264C324 276 324 288 320 298L294 302C292 288 288 280 280 272C264 258 248 242 238 220Z";
  const face = f
    ? "M166 120C164 146 172 164 186 175C194 181 202 181 210 175C224 164 232 146 230 120C228 98 214 88 198 88C182 88 168 98 166 120Z"
    : "M164 118C162 142 166 160 180 174C190 184 206 184 216 174C230 160 234 142 232 118C230 96 214 86 198 86C182 86 166 96 164 118Z";
  const kilt = f
    ? "M160 296C184 306 216 306 240 296C252 316 260 336 262 352L246 344L240 364L224 346L210 368L198 346L184 366L172 346L156 360L152 342L138 348C142 330 150 312 160 296Z"
    : "M160 298C184 308 216 308 240 298C254 320 262 342 266 362L248 350L242 374L224 352L212 382L198 354L184 378L172 352L154 370L150 348L134 356C138 336 148 316 160 298Z";
  return (
    <>
      <defs>
        <linearGradient id={`${id}-s`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={shift(skin, 0.16)} /><stop offset=".55" stopColor={skin} /><stop offset="1" stopColor={skinLo} /></linearGradient>
        <linearGradient id={`${id}-h`} x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stopColor={hairHi} /><stop offset=".45" stopColor={hair} /><stop offset="1" stopColor={hairLo} /></linearGradient>
        <linearGradient id={`${id}-c`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={shift(cloth, 0.12)} /><stop offset="1" stopColor={shift(cloth, -0.4)} /></linearGradient>
        <clipPath id={`${id}-b`}><path d={body} /></clipPath>
        <clipPath id={`${id}-f`}><path d={face} /></clipPath>
        <clipPath id={`${id}-al`}><path d={armL} /></clipPath>
        <clipPath id={`${id}-ar`}><path d={armR} /></clipPath>
        <clipPath id={`${id}-k`}><path d={kilt} /></clipPath>
      </defs>

      <Cape tint={tint.cloak} id={id} />

      {/* hair behind the head: a wild mane for him, a long tail carried by the wind for her */}
      {f ? (
        <path d="M214 88C250 66 296 78 316 116C330 146 322 178 346 204C322 206 306 196 298 182C300 204 312 220 328 232C298 234 276 214 270 184C264 158 254 134 226 122Z" fill={`url(#${id}-h)`} stroke={INK} />
      ) : (
        <path d="M166 96C142 104 130 126 134 146L112 138C114 160 126 174 142 180L122 186C138 202 160 206 180 200H222C242 204 262 200 276 184L258 180C274 170 284 154 284 134L264 144C266 122 252 102 232 94Z" fill={hairLo} stroke={INK} />
      )}

      {/* legs, wide and grounded */}
      <path d={f ? "M164 300C156 326 150 356 146 384C144 402 142 416 142 428L172 430C176 402 184 366 196 326L204 326C216 362 226 398 232 430L262 426C260 408 258 392 254 376C250 348 244 324 236 300Z" : "M160 302C146 330 140 358 138 384C134 402 132 416 132 428L168 432C174 404 184 368 197 330L203 330C216 364 228 400 236 432L272 426C268 408 266 394 262 378C258 352 250 326 240 302Z"} fill={legs} stroke={INK} />
      <path d="M204 330C216 364 228 400 236 432L272 426C268 408 266 394 262 378C258 352 250 326 240 302L214 306Z" fill="#160a1c" opacity={0.26} />
      <path d={f ? "M150 372L180 376M147 388L176 392M242 372L252 370M230 386L256 382" : "M141 372L178 378M138 390L174 396M226 380L262 374M231 398L266 392"} stroke={shift(legs, 0.35)} strokeWidth={5} opacity={0.75} />
      <Boots tint={tint.boots ?? [gold, blood, shift(gold, 0.4)]} bare={!tint.boots} />

      {/* the whole upper body leans into the blow, the head stays level */}
      <g transform="rotate(-4 200 306)">
      {/* the arm that holds the weapon */}
      <path d={armL} fill={`url(#${id}-s)`} stroke={INK} />
      <g clipPath={`url(#${id}-al)`}>
        <path d="M168 222C152 246 136 262 118 280C108 292 102 300 98 310L116 314L176 244Z" fill="#4a1020" opacity={0.28} />
        <path d={f ? "M132 214C140 220 146 230 146 242C138 236 130 236 122 240C130 232 134 224 132 214Z" : "M118 206C130 214 138 228 136 246C126 236 116 236 104 244C114 232 120 220 118 206Z"} fill={blood} />
        <path d="M66 262L112 286V320H60Z" fill="#e9dcc0" />
        <path d="M62 270L112 292M62 282L108 304M84 258L74 306" stroke="#a8936c" strokeWidth={2.5} />
        <path d="M78 262L110 280L106 292L72 274Z" fill={blood} opacity={0.85} />
      </g>
      <path d={armL} stroke={INK} />

      {/* the arm that carries the shield */}
      <path d={armR} fill={`url(#${id}-s)`} stroke={INK} />
      <g clipPath={`url(#${id}-ar)`}>
        <path d="M236 224C250 246 266 262 282 276C290 286 292 294 292 306H276L226 236Z" fill="#4a1020" opacity={0.3} />
        <path d="M322 260L280 272L276 310H330Z" fill="#e9dcc0" />
        <path d="M280 280L326 268M282 292L328 282" stroke="#a8936c" strokeWidth={2.5} />
        <path d="M330 262C326 250 306 236 300 220L290 226C300 246 306 262 306 304H330Z" fill="#160a1c" opacity={0.2} />
      </g>
      <path d={armR} stroke={INK} />

      {/* neck and torso */}
      <path d={f ? "M186 166H214L216 194C206 202 194 202 184 194Z" : "M180 164H218L224 194C210 204 190 204 176 194Z"} fill={skinLo} stroke={INK} />
      <path d={body} fill={`url(#${id}-s)`} />
      <g clipPath={`url(#${id}-b)`}>
        {f ? (
          <>
            {/* a high wrapped top, tied on one side */}
            <path d="M150 214C172 204 182 200 188 190H214C220 200 230 206 250 212V276C218 268 182 268 150 276Z" fill={blood} />
            <path d="M150 230C184 222 218 236 250 226M150 246C184 238 218 252 250 242M152 262C184 254 216 268 248 258" stroke={shift(blood, 0.3)} strokeWidth={3} />
            <path d="M190 276C196 284 196 294 192 304M212 278C206 286 206 296 210 304" stroke={blood} strokeWidth={4} />
          </>
        ) : (
          <>
            <path d="M150 230C166 244 188 244 199 234C210 244 234 244 250 230M199 236V300M180 262C188 266 192 266 198 262M200 262C206 266 212 266 220 262M182 280C188 284 193 284 198 280M200 280C206 284 211 284 218 280" stroke={skinLo} strokeWidth={3.5} />
            {/* blood marks: one drop at the heart, claws that reach the ribs */}
            <path d="M200 200C208 214 214 222 214 232C214 241 208 246 200 246C192 246 186 241 186 232C186 222 192 214 200 200Z" fill={blood} />
            <path d="M200 212C204 220 207 225 207 231C207 236 204 239 200 239C196 239 193 236 193 231C193 225 196 220 200 212Z" fill={skin} />
            <path d="M180 226C166 220 154 212 140 212C150 222 154 236 152 250C160 238 170 230 180 226ZM220 226C234 220 246 212 260 212C250 222 246 236 248 250C240 238 230 230 220 226Z" fill={blood} />
            <path d="M184 252C176 258 172 268 174 282C178 272 184 264 192 258ZM216 252C224 258 228 268 226 282C222 272 216 264 208 258Z" fill={blood} />
          </>
        )}
        <path d="M226 186H270V314H206C226 284 236 240 226 186Z" fill="#160a1c" opacity={0.22} />
        <path d="M176 190C186 204 214 204 224 190V200C212 214 188 214 176 200Z" fill="#4a1020" opacity={0.35} />
      </g>
      <path d={body} stroke={INK} />

      </g>

      {/* torn war kilt, its front panel stained */}
      <path d={kilt} fill={`url(#${id}-c)`} stroke={INK} />
      <g clipPath={`url(#${id}-k)`}>
        <path d="M186 296H216L224 392H176Z" fill={blood} />
        <path d="M201 318C207 328 211 334 211 341C211 347 207 351 201 351C195 351 191 347 191 341C191 334 195 328 201 318Z" fill={gold} />
        <path d="M168 300C162 318 158 334 156 352M176 302C172 320 170 334 168 350M228 302C234 318 238 334 240 350M238 300C246 316 250 330 254 346" stroke="#160a1c" strokeWidth={2.5} opacity={0.35} />
        <path d="M222 292H272V390H236C238 350 234 320 222 292Z" fill="#160a1c" opacity={0.25} />
      </g>
      <path d={kilt} stroke={INK} />
      <path d={f ? "M160 290C184 300 216 300 240 290L243 306C216 317 184 317 157 306Z" : "M160 292C184 302 216 302 240 292L243 309C216 320 184 320 157 309Z"} fill={tint.belt?.[0] ?? gold} stroke={INK} />
      <path d={f ? "M160 294C184 304 216 304 240 294" : "M160 296C184 306 216 306 240 296"} stroke={tint.belt?.[2] ?? shift(gold, 0.45)} strokeWidth={2.5} />
      <path d="M187 296L200 290L213 296L215 314L200 322L185 314Z" fill={tint.belt?.[1] ?? blood} stroke={INK} />
      <path d="M193 300L200 297L207 300V310L200 314L193 310Z" fill={tint.belt?.[2] ?? gold} />

      <g transform="rotate(-4 200 306)">
      {/* one shoulder guarded, the other left bare: he wants to be hit */}
      <path d={f ? "M232 196C248 184 272 192 280 214C284 226 282 236 278 240C264 232 248 228 236 226Z" : "M238 194C254 178 286 184 298 210C304 224 302 238 298 244C280 234 258 230 240 230Z"} fill={shift(blood, 0.05)} stroke={INK} />
      <path d={f ? "M242 200C256 196 268 204 274 220" : "M248 200C264 192 282 200 290 220"} stroke={gold} strokeWidth={4} />
      <path d={f ? "M262 190L276 170L278 200Z" : "M272 186L292 162L294 200Z"} fill="#efe3c8" stroke={INK} />

      {worn("amulet")}

      {/* head */}
      <g transform="rotate(6 200 176)">
      <path d={face} fill={`url(#${id}-s)`} />
      <g clipPath={`url(#${id}-f)`}>
        <path d="M216 84H240V190H190C212 172 224 130 216 84Z" fill="#4a1020" opacity={0.24} />
        <path d="M160 86H236V114C214 106 184 106 160 118Z" fill="#4a1020" opacity={0.3} />
        {/* marks under the eyes */}
        <path d={f ? "M174 148L182 168L184 149Z" : "M170 146L178 172L183 148ZM220 148L222 170L228 146Z"} fill={blood} />
      </g>
      <path d={face} stroke={INK} />
      {/* eyes: narrow, looking to the weapon side */}
      <path d={f ? "M171 137C176 127 188 127 193 138C188 146 176 147 171 137ZM206 138C211 127 222 127 226 136C222 146 211 146 206 138Z" : "M170 138C176 130 187 131 193 139C187 146 176 146 170 138ZM206 139C212 131 222 130 227 138C222 146 212 146 206 139Z"} fill="#fff8ec" />
      <ellipse cx={181} cy={138} rx={5} ry={f ? 7.5 : 6} fill={blood} />
      <ellipse cx={215.5} cy={138} rx={5} ry={f ? 7.5 : 6} fill={blood} />
      <circle cx={181} cy={138} r={2.6} fill={INK} /><circle cx={215.5} cy={138} r={2.6} fill={INK} />
      <circle cx={179} cy={135} r={1.7} fill="#fff" /><circle cx={213.5} cy={135} r={1.7} fill="#fff" />
      <path d={f ? "M168 138C174 125 188 125 194 137M205 137C210 125 223 125 229 137M168 138L163 133M229 137L234 132" : "M168 138C176 128 188 129 194 138M205 138C211 129 222 128 229 138"} stroke={INK} strokeWidth={3.6} />
      <path d={f ? "M170 122C177 118 186 119 192 124M207 124C213 119 221 118 227 122" : "M166 124L192 131M206 131L231 123"} stroke={f ? hairLo : INK} strokeWidth={f ? 3.5 : 5.5} />
      <path d="M197 146L194 155L199 156" stroke={skinLo} strokeWidth={2.6} />
      {f ? <path d="M188 166C194 169 202 168 208 164" stroke={INK} strokeWidth={2.8} /> : <path d="M184 166C192 170 204 169 212 162M212 162L214 159" stroke={INK} strokeWidth={3} />}
      {!f && <path d="M192 174C196 176 202 176 206 174" stroke={skinLo} strokeWidth={2.4} />}

      {/* top of the hair, then the hat, then a few locks over its edge so that it sits on the head */}
      <path d={f ? "M158 142C148 104 160 72 196 68C230 64 252 92 240 142C238 128 234 116 227 107C224 116 218 122 210 125C212 118 212 112 210 106C198 120 184 127 170 126C164 130 160 135 158 142Z" : "M156 138C148 118 150 96 164 82L150 78C164 66 180 64 190 68L192 52C204 56 212 62 216 70L238 62C236 74 236 80 234 84C250 98 252 118 242 138C240 126 236 116 228 108L220 118L212 104L198 120L190 104L178 118L172 108C164 116 158 126 156 138Z"} fill={`url(#${id}-h)`} stroke={INK} />
      <path d={f ? "M172 90C182 78 202 74 218 82" : "M172 88C182 76 200 74 212 82"} stroke={hairHi} strokeWidth={5} opacity={0.8} />
      {worn("hat")}
      <path d={f ? "M160 100C152 116 150 140 158 164C162 150 164 134 172 116ZM238 100C246 118 246 140 240 160C236 146 234 132 226 116Z" : "M160 100C148 112 144 132 150 152C154 144 156 138 158 134C158 142 160 148 164 154C164 140 166 126 174 112ZM238 100C250 114 254 132 248 152C244 144 242 138 240 134C240 142 238 148 234 154C234 140 232 126 224 112Z"} fill={`url(#${id}-h)`} stroke={INK} />

      </g>

      {/* hands closed on what they hold */}
      <path d="M284 292C294 284 312 286 322 294C326 304 322 316 312 320C300 324 288 320 284 312Z" fill={skin} stroke={INK} />
      {worn("shield")}
      {worn("weapon")}
      <path d="M66 290C74 282 92 284 102 294C106 304 102 318 92 322C80 326 68 320 64 310C62 302 62 296 66 290Z" fill={`url(#${id}-s)`} stroke={INK} />
      <path d="M66 298C74 296 82 298 88 302M65 306C72 304 80 306 86 310M69 315C74 313 80 314 84 317" stroke={skinLo} strokeWidth={2.6} />
      </g>
    </>
  );
}
