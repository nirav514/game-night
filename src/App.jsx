import { useState, useEffect, useCallback, useRef } from "react";

const GAMES = {
  catan: { name: "Catan", emoji: "🏝️", color: "#f5a623", maxPlayers: 6, minPlayers: 2 },
  mariokart: { name: "Mario Kart", emoji: "🏎️", color: "#e8445a", maxPlayers: 4, minPlayers: 2 },
  tabletennis: { name: "Table Tennis", emoji: "🏓", color: "#4ecdc4", maxPlayers: 2, minPlayers: 2 },
};

const PLACE_POINTS = { 1: 10, 2: 7, 3: 5, 4: 3, 5: 2, 6: 1 };
const PLACE_LABELS = { 1: "🥇", 2: "🥈", 3: "🥉", 4: "4th", 5: "5th", 6: "6th" };
const COLORS = ["#e8445a", "#f5a623", "#4ecdc4", "#9b59b6", "#2ecc71", "#ff7675"];

function generateId() { return Math.random().toString(36).slice(2, 9); }

async function loadData(key) {
  try { const r = await window.storage.get(key, true); return r ? JSON.parse(r.value) : null; }
  catch { return null; }
}
async function saveData(key, val) {
  try { await window.storage.set(key, JSON.stringify(val), true); } catch {}
}

function computeLeaderboard(players, sessions) {
  const stats = {};
  players.forEach(p => { stats[p.id] = { player: p, points: 0, wins: 0, games: 0, gameCounts: {} }; });
  [...sessions].sort((a,b) => a.timestamp - b.timestamp).forEach(s => {
    s.results.forEach(r => {
      if (!stats[r.playerId]) return;
      stats[r.playerId].points += PLACE_POINTS[r.place] || 0;
      stats[r.playerId].games += 1;
      if (r.place === 1) stats[r.playerId].wins += 1;
      stats[r.playerId].gameCounts[s.game] = (stats[r.playerId].gameCounts[s.game] || 0) + 1;
    });
  });
  return Object.values(stats).sort((a, b) => b.points - a.points || b.wins - a.wins);
}

function Confetti({ active }) {
  if (!active) return null;
  return (
    <div style={{ position:"fixed", top:0, left:0, width:"100%", pointerEvents:"none", zIndex:9999 }}>
      {Array.from({length:40},(_,i)=>({
        id:i, left:`${Math.random()*100}%`, delay:`${Math.random()}s`,
        color:COLORS[i%COLORS.length], size:6+Math.random()*10,
      })).map(p=>(
        <div key={p.id} style={{
          position:"absolute", top:"-20px", left:p.left, width:p.size, height:p.size,
          borderRadius:Math.random()>0.5?"50%":"2px", background:p.color,
          animationDelay:p.delay, animation:"fall 2.5s ease-in forwards",
        }}/>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 📺 DISPLAY BOARD — optimized for iPad / Apple TV
// ─────────────────────────────────────────────────────────────────────────────
function DisplayBoard({ players, sessions, onExit }) {
  const [liveData, setLiveData] = useState({ players, sessions });
  const [justUpdated, setJustUpdated] = useState(false);
  const prevRef = useRef({});

  useEffect(() => {
    const poll = async () => {
      const p = await loadData("gn_players");
      const s = await loadData("gn_sessions");
      const np = p || liveData.players;
      const ns = s || liveData.sessions;
      const board = computeLeaderboard(np, ns);
      if (board.some(e => prevRef.current[e.player.id] !== e.points)) {
        setJustUpdated(true);
        setTimeout(() => setJustUpdated(false), 3000);
      }
      board.forEach(e => { prevRef.current[e.player.id] = e.points; });
      setLiveData({ players: np, sessions: ns });
    };
    const id = setInterval(poll, 8000);
    return () => clearInterval(id);
  }, []);

  const board = computeLeaderboard(liveData.players, liveData.sessions);
  const top3 = board.slice(0, 3);
  const rest = board.slice(3);

  const podiumOrder = [
    { idx: 1, order: 0, medal: "🥈", scale: 0.88, ht: 160, glowColor: "#aaa" },
    { idx: 0, order: 1, medal: "🥇", scale: 1.0,  ht: 200, glowColor: "#f5a623" },
    { idx: 2, order: 2, medal: "🥉", scale: 0.82, ht: 130, glowColor: "#cd7f32" },
  ];

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Boogaloo&family=Nunito:wght@700;800&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        body{background:#05010f;overflow:hidden;}
        @keyframes fall{0%{transform:translateY(0) rotate(0deg);opacity:1}100%{transform:translateY(100vh) rotate(720deg);opacity:0}}
        @keyframes marquee{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}
        @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
        @keyframes glow-pulse{0%,100%{opacity:.5}50%{opacity:1}}
        @keyframes slide-in{from{opacity:0;transform:translateX(20px)}to{opacity:1;transform:translateX(0)}}
        @keyframes star-twinkle{0%,100%{opacity:.1}50%{opacity:.6}}
      `}</style>
      <div style={{
        position:"fixed", inset:0, zIndex:10000,
        background:"linear-gradient(160deg,#05010f 0%,#0d0829 45%,#070f22 100%)",
        color:"#fff", fontFamily:"'Nunito',sans-serif",
        display:"flex", flexDirection:"column", overflow:"hidden",
      }}>
        {/* Stars */}
        <div style={{position:"absolute",inset:0,pointerEvents:"none"}}>
          {Array.from({length:60},(_,i)=>(
            <div key={i} style={{
              position:"absolute", left:`${Math.random()*100}%`, top:`${Math.random()*100}%`,
              width:1+Math.random()*2, height:1+Math.random()*2, borderRadius:"50%", background:"#fff",
              animation:`star-twinkle ${2+Math.random()*5}s ease-in-out infinite`,
              animationDelay:`${Math.random()*5}s`,
            }}/>
          ))}
        </div>

        {/* Header bar */}
        <div style={{
          padding:"18px 40px 14px", display:"flex", alignItems:"center",
          justifyContent:"space-between", borderBottom:"1px solid rgba(255,255,255,0.05)",
          background:"rgba(0,0,0,0.2)", backdropFilter:"blur(10px)", flexShrink:0, position:"relative", zIndex:5,
        }}>
          <div style={{display:"flex",alignItems:"center",gap:18}}>
            <div style={{
              fontFamily:"'Fredoka One',cursive", fontSize:38,
              background:"linear-gradient(135deg,#f5a623,#e8445a,#4ecdc4)",
              WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent",
            }}>GAME NIGHT</div>
            <div style={{
              background:"rgba(245,166,35,0.12)", border:"1px solid rgba(245,166,35,0.25)",
              borderRadius:20, padding:"5px 14px", fontFamily:"'Boogaloo',cursive",
              fontSize:13, color:"#f5a623", letterSpacing:"0.1em",
            }}>🎂 BIRTHDAY TOURNAMENT</div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:24}}>
            {[
              {label:"GAMES PLAYED", val:liveData.sessions.length, color:"#f5a623"},
              {label:"PLAYERS", val:liveData.players.length, color:"#4ecdc4"},
            ].map(s=>(
              <div key={s.label} style={{textAlign:"right"}}>
                <div style={{fontFamily:"'Boogaloo',cursive",fontSize:12,color:"rgba(255,255,255,0.3)",letterSpacing:"0.1em"}}>{s.label}</div>
                <div style={{fontFamily:"'Fredoka One',cursive",fontSize:32,color:s.color,lineHeight:1}}>{s.val}</div>
              </div>
            ))}
            {justUpdated && (
              <div style={{
                background:"rgba(78,205,196,0.15)", border:"1px solid #4ecdc4",
                borderRadius:20, padding:"6px 14px", color:"#4ecdc4",
                fontFamily:"'Boogaloo',cursive", fontSize:14, animation:"slide-in 0.3s ease",
              }}>🔄 Updated!</div>
            )}
            <button onClick={onExit} style={{
              background:"rgba(255,255,255,0.06)", border:"1px solid rgba(255,255,255,0.12)",
              borderRadius:10, padding:"8px 16px", color:"rgba(255,255,255,0.35)",
              cursor:"pointer", fontFamily:"'Boogaloo',cursive", fontSize:13,
            }}>✕ Exit</button>
          </div>
        </div>

        {/* Main area */}
        <div style={{flex:1, display:"flex", flexDirection:"column", padding:"20px 40px 0", overflow:"hidden", position:"relative", zIndex:2}}>
          {board.length === 0 ? (
            <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:16}}>
              <div style={{fontSize:80}}>🎮</div>
              <div style={{fontFamily:"'Fredoka One',cursive",fontSize:36,color:"rgba(255,255,255,0.3)"}}>No games yet — let's play!</div>
            </div>
          ) : (
            <>
              {/* Podium top 3 */}
              {top3.length > 0 && (
                <div style={{display:"flex",alignItems:"flex-end",justifyContent:"center",gap:24,marginBottom:24,flexShrink:0}}>
                  {podiumOrder.map(cfg => {
                    const entry = top3[cfg.idx];
                    if (!entry) return null;
                    const isFirst = cfg.idx === 0;
                    return (
                      <div key={entry.player.id} style={{
                        order:cfg.order, display:"flex", flexDirection:"column",
                        alignItems:"center", gap:8,
                        animation: isFirst ? "float 3s ease-in-out infinite" : "none",
                      }}>
                        {/* Avatar */}
                        <div style={{
                          width:isFirst?120:96, height:isFirst?120:96, borderRadius:"50%",
                          background:`radial-gradient(circle at 35% 35%, ${entry.player.color}55, ${entry.player.color}18)`,
                          border:`3px solid ${entry.player.color}`,
                          display:"flex", alignItems:"center", justifyContent:"center",
                          fontSize:isFirst?48:36, fontFamily:"'Fredoka One',cursive",
                          boxShadow:`0 0 ${isFirst?50:30}px ${entry.player.color}44`,
                          animation: isFirst ? `glow-pulse 2s ease-in-out infinite` : "none",
                        }}>
                          {entry.player.name.charAt(0).toUpperCase()}
                        </div>
                        {/* Name & score */}
                        <div style={{textAlign:"center"}}>
                          <div style={{fontFamily:"'Fredoka One',cursive",fontSize:isFirst?28:22,color:entry.player.color,lineHeight:1.1}}>
                            {entry.player.name}
                          </div>
                          <div style={{
                            fontFamily:"'Fredoka One',cursive",fontSize:isFirst?44:34,
                            background: isFirst
                              ? "linear-gradient(135deg,#f5a623,#fffbe6)"
                              : "linear-gradient(135deg,#bbb,#fff)",
                            WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent",
                          }}>{entry.points}<span style={{fontSize:isFirst?20:16,opacity:0.6}}>pts</span></div>
                          <div style={{fontSize:12,color:"rgba(255,255,255,0.35)",fontFamily:"'Boogaloo',cursive"}}>
                            {entry.wins}W · {entry.games}G ·{" "}
                            {Object.entries(entry.gameCounts).map(([g,c])=>`${GAMES[g]?.emoji}×${c}`).join(" ")}
                          </div>
                        </div>
                        {/* Podium block */}
                        <div style={{
                          width:isFirst?180:148, height:cfg.ht, flexShrink:0,
                          background:isFirst
                            ? `linear-gradient(180deg,${entry.player.color}33,${entry.player.color}08)`
                            : `linear-gradient(180deg,rgba(255,255,255,0.09),rgba(255,255,255,0.02))`,
                          border:`2px solid ${isFirst?entry.player.color+"55":"rgba(255,255,255,0.08)"}`,
                          borderBottom:"none", borderRadius:"14px 14px 0 0",
                          display:"flex", alignItems:"center", justifyContent:"center",
                          fontSize:isFirst?56:46,
                        }}>
                          {cfg.medal}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Remaining players */}
              {rest.length > 0 && (
                <div style={{
                  display:"grid",
                  gridTemplateColumns: rest.length > 3 ? "repeat(2,1fr)" : "1fr",
                  gap:10, flex:"1 1 auto", overflow:"hidden",
                }}>
                  {rest.map((entry, i) => (
                    <div key={entry.player.id} style={{
                      background:"rgba(255,255,255,0.03)",
                      border:"1px solid rgba(255,255,255,0.07)",
                      borderLeft:`4px solid ${entry.player.color}`,
                      borderRadius:12, padding:"12px 20px",
                      display:"flex", alignItems:"center", gap:14,
                    }}>
                      <span style={{fontFamily:"'Fredoka One',cursive",fontSize:24,color:"rgba(255,255,255,0.25)",minWidth:42,textAlign:"center"}}>
                        #{i+4}
                      </span>
                      <div style={{flex:1}}>
                        <div style={{fontFamily:"'Fredoka One',cursive",fontSize:22,color:entry.player.color}}>{entry.player.name}</div>
                        <div style={{fontSize:12,color:"rgba(255,255,255,0.3)",fontFamily:"'Boogaloo',cursive"}}>
                          {entry.wins}W · {entry.games}G ·{" "}
                          {Object.entries(entry.gameCounts).map(([g,c])=>`${GAMES[g]?.emoji}×${c}`).join(" ")}
                        </div>
                      </div>
                      <div style={{fontFamily:"'Fredoka One',cursive",fontSize:32,color:"#f5a623"}}>
                        {entry.points}<span style={{fontSize:15,opacity:0.5}}>pts</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Marquee ticker */}
        <div style={{borderTop:"1px solid rgba(255,255,255,0.05)",background:"rgba(0,0,0,0.25)",flexShrink:0,padding:"10px 0",overflow:"hidden"}}>
          <div style={{
            display:"inline-flex", whiteSpace:"nowrap",
            animation:"marquee 30s linear infinite",
            fontFamily:"'Boogaloo',cursive", fontSize:14, color:"rgba(255,255,255,0.25)", letterSpacing:"0.08em",
          }}>
            {[...Array(2)].map((_,i)=>(
              <span key={i}>
                &nbsp;&nbsp;🎂 Birthday Game Night Tournament &nbsp;·&nbsp; Live Leaderboard &nbsp;·&nbsp;
                {Object.entries(GAMES).map(([,g])=>`${g.emoji} ${g.name}`).join(" · ")}
                &nbsp;·&nbsp; Points: {Object.entries(PLACE_POINTS).map(([pl,pts])=>`${PLACE_LABELS[+pl]}=${pts}pts`).join(" ")}
                &nbsp;&nbsp;&nbsp;&nbsp;
              </span>
            ))}
          </div>
        </div>

        <div style={{position:"absolute",bottom:14,right:20,fontFamily:"'Boogaloo',cursive",fontSize:11,color:"rgba(255,255,255,0.12)"}}>
          🔄 Live · refreshes every 8s
        </div>
      </div>
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main App
// ─────────────────────────────────────────────────────────────────────────────
function Tab({ label, active, onClick, badge }) {
  return (
    <button onClick={onClick} style={{
      fontFamily:"'Boogaloo',cursive", fontSize:15,
      padding:"10px 18px", border:"none", borderRadius:12,
      background:active?"#f5a623":"rgba(255,255,255,0.07)",
      color:active?"#1a0a2e":"rgba(255,255,255,0.65)",
      cursor:"pointer", transition:"all 0.2s", position:"relative",
      transform:active?"scale(1.05)":"scale(1)",
      boxShadow:active?"0 0 18px rgba(245,166,35,0.45)":"none",
    }}>
      {label}
      {badge > 0 && <span style={{
        position:"absolute", top:-6, right:-6, background:"#e8445a",
        color:"#fff", borderRadius:"50%", width:18, height:18,
        display:"flex", alignItems:"center", justifyContent:"center", fontSize:10,
      }}>{badge}</span>}
    </button>
  );
}

function PlayersTab({ players, setPlayers }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [added, setAdded] = useState(false);

  const addPlayer = async () => {
    const t = name.trim();
    if (!t) return setError("Enter a name!");
    if (players.find(p=>p.name.toLowerCase()===t.toLowerCase())) return setError("Name already taken!");
    const p = { id:generateId(), name:t, joinedAt:Date.now(), color:COLORS[players.length%COLORS.length] };
    const updated = [...players, p];
    setPlayers(updated); await saveData("gn_players", updated);
    setName(""); setError(""); setAdded(true); setTimeout(()=>setAdded(false),2000);
  };

  return (
    <div>
      <h2 style={S.sectionTitle}>👥 Sign Up Players</h2>
      <div style={{display:"flex",gap:10,marginBottom:8}}>
        <input value={name} onChange={e=>{setName(e.target.value);setError("");}}
          onKeyDown={e=>e.key==="Enter"&&addPlayer()}
          placeholder="Enter player name…" style={S.input}/>
        <button onClick={addPlayer} style={S.btnPrimary}>+ Add</button>
      </div>
      {error && <p style={{color:"#e8445a",fontFamily:"'Boogaloo',cursive",margin:"0 0 12px"}}>{error}</p>}
      {added && <p style={{color:"#4ecdc4",fontFamily:"'Boogaloo',cursive",margin:"0 0 12px"}}>✅ Player added!</p>}
      {players.length===0 ? <div style={S.emptyCard}>No players yet. Add some above! 🎮</div> : (
        <div style={{display:"flex",flexWrap:"wrap",gap:10}}>
          {players.map(p=>(
            <div key={p.id} style={{...S.playerChip,borderColor:p.color,boxShadow:`0 0 12px ${p.color}44`}}>
              <span style={{color:p.color,fontWeight:700}}>{p.name}</span>
              <button onClick={async()=>{const u=players.filter(x=>x.id!==p.id);setPlayers(u);await saveData("gn_players",u);}} style={S.removeBtn}>✕</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function LogGameTab({ players, sessions, setSessions }) {
  const [game, setGame] = useState("catan");
  const [selected, setSelected] = useState([]);
  const [placements, setPlacements] = useState({});
  const [saved, setSaved] = useState(false);
  const gi = GAMES[game];

  const toggle = id => {
    if (selected.includes(id)) { setSelected(selected.filter(s=>s!==id)); const p={...placements}; delete p[id]; setPlacements(p); }
    else if (selected.length < gi.maxPlayers) setSelected([...selected,id]);
  };
  const setPlace = (pid, place) => {
    const ex = Object.entries(placements).find(([id,pl])=>pl===place&&id!==pid);
    const u = {...placements}; if(ex) delete u[ex[0]]; u[pid]=place; setPlacements(u);
  };
  const canSave = selected.length>=gi.minPlayers && selected.every(id=>placements[id]);
  const save = async () => {
    const results = selected.map(id=>({playerId:id,place:placements[id]})).sort((a,b)=>a.place-b.place);
    const s = {id:generateId(),game,results,timestamp:Date.now()};
    const u = [s,...sessions]; setSessions(u); await saveData("gn_sessions",u);
    setSelected([]); setPlacements({}); setSaved(true); setTimeout(()=>setSaved(false),2500);
  };

  return (
    <div>
      <h2 style={S.sectionTitle}>📝 Log a Game</h2>
      {saved && <div style={S.successBanner}>🎉 Game saved to the leaderboard!</div>}
      <div style={S.card}>
        <p style={S.label}>Select Game</p>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          {Object.entries(GAMES).map(([key,g])=>(
            <button key={key} onClick={()=>{setGame(key);setSelected([]);setPlacements({});}} style={{
              ...S.gameBtn,
              background:game===key?g.color:"rgba(255,255,255,0.06)",
              color:game===key?"#1a0a2e":"#fff",
              boxShadow:game===key?`0 0 20px ${g.color}66`:"none",
              border:`2px solid ${game===key?g.color:"rgba(255,255,255,0.1)"}`,
            }}>
              <span style={{fontSize:24}}>{g.emoji}</span>
              <span style={{fontFamily:"'Boogaloo',cursive",fontSize:14}}>{g.name}</span>
            </button>
          ))}
        </div>
      </div>
      <div style={S.card}>
        <p style={S.label}>Who Played? ({selected.length}/{gi.maxPlayers})</p>
        {players.length===0 ? <p style={{color:"rgba(255,255,255,0.4)",fontFamily:"'Boogaloo',cursive"}}>Add players first!</p> : (
          <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
            {players.map(p=>{
              const sel=selected.includes(p.id);
              return (
                <button key={p.id} onClick={()=>toggle(p.id)} style={{
                  ...S.playerChip,
                  cursor:(!sel&&selected.length>=gi.maxPlayers)?"not-allowed":"pointer",
                  opacity:(!sel&&selected.length>=gi.maxPlayers)?0.4:1,
                  background:sel?`${p.color}22`:"transparent",
                  borderColor:sel?p.color:"rgba(255,255,255,0.2)",
                  color:sel?p.color:"rgba(255,255,255,0.7)",
                }}>{p.name}</button>
              );
            })}
          </div>
        )}
      </div>
      {selected.length>=gi.minPlayers && (
        <div style={S.card}>
          <p style={S.label}>Assign Placements</p>
          {selected.map(id=>{
            const p=players.find(pl=>pl.id===id);
            return (
              <div key={id} style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
                <span style={{color:p.color,fontFamily:"'Boogaloo',cursive",minWidth:110,fontSize:15}}>{p.name}</span>
                <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                  {Array.from({length:selected.length},(_,i)=>i+1).map(place=>(
                    <button key={place} onClick={()=>setPlace(id,place)} style={{
                      width:38,height:38,borderRadius:8,
                      border:`2px solid ${placements[id]===place?gi.color:"rgba(255,255,255,0.15)"}`,
                      background:placements[id]===place?`${gi.color}33`:"rgba(255,255,255,0.04)",
                      color:placements[id]===place?gi.color:"rgba(255,255,255,0.5)",
                      fontFamily:"'Boogaloo',cursive",fontSize:14,cursor:"pointer",
                    }}>{PLACE_LABELS[place]}</button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <button onClick={save} disabled={!canSave} style={{
        ...S.btnPrimary,opacity:canSave?1:0.35,cursor:canSave?"pointer":"not-allowed",
        fontSize:16,padding:"14px 32px",width:"100%",
      }}>💾 Save Game Result</button>
    </div>
  );
}

function LeaderboardTab({ players, sessions }) {
  const board = computeLeaderboard(players, sessions);
  return (
    <div>
      <h2 style={S.sectionTitle}>🏆 Leaderboard</h2>
      {board.length===0 ? <div style={S.emptyCard}>No games logged yet. Play something! 🎮</div> : (
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          {board.map((entry,i)=>{
            const rank=i+1, isTop=rank<=3;
            const medal=rank===1?"🥇":rank===2?"🥈":rank===3?"🥉":`#${rank}`;
            return (
              <div key={entry.player.id} style={{
                ...S.card,
                border:`2px solid ${isTop?entry.player.color:"rgba(255,255,255,0.08)"}`,
                boxShadow:isTop?`0 0 20px ${entry.player.color}33`:"none",
                background:isTop?`linear-gradient(135deg,${entry.player.color}15,rgba(255,255,255,0.03))`:"rgba(255,255,255,0.04)",
                padding:"14px 18px",display:"flex",alignItems:"center",gap:14,flexWrap:"wrap",
              }}>
                <span style={{fontSize:isTop?28:18,minWidth:36,textAlign:"center"}}>{medal}</span>
                <div style={{flex:1}}>
                  <div style={{fontFamily:"'Boogaloo',cursive",fontSize:18,color:entry.player.color}}>{entry.player.name}</div>
                  <div style={{fontSize:12,color:"rgba(255,255,255,0.45)",marginTop:2}}>
                    {entry.games} game{entry.games!==1?"s":""} · {entry.wins} win{entry.wins!==1?"s":""} ·{" "}
                    {Object.entries(entry.gameCounts).map(([g,c])=>`${GAMES[g]?.emoji}×${c}`).join("  ")}
                  </div>
                </div>
                <div style={{textAlign:"right"}}>
                  <div style={{fontFamily:"'Boogaloo',cursive",fontSize:26,color:"#f5a623"}}>{entry.points}</div>
                  <div style={{fontSize:11,color:"rgba(255,255,255,0.4)"}}>pts</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <div style={{...S.card,marginTop:20,padding:16}}>
        <p style={{...S.label,marginBottom:10}}>Point System</p>
        <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
          {Object.entries(PLACE_POINTS).map(([place,pts])=>(
            <div key={place} style={{background:"rgba(255,255,255,0.06)",borderRadius:8,padding:"6px 12px",fontFamily:"'Boogaloo',cursive",fontSize:13,color:"#f5a623"}}>
              {PLACE_LABELS[+place]} = {pts}pts
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function HistoryTab({ players, sessions, setSessions }) {
  return (
    <div>
      <h2 style={S.sectionTitle}>📜 Game History</h2>
      {sessions.length===0 ? <div style={S.emptyCard}>No games played yet!</div> : (
        <div style={{display:"flex",flexDirection:"column",gap:10}}>
          {sessions.map(s=>{
            const g=GAMES[s.game], d=new Date(s.timestamp);
            return (
              <div key={s.id} style={{...S.card,padding:"14px 16px",border:`1px solid ${g.color}44`}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:8}}>
                  <div style={{display:"flex",alignItems:"center",gap:10}}>
                    <span style={{fontSize:22}}>{g.emoji}</span>
                    <div>
                      <div style={{fontFamily:"'Boogaloo',cursive",color:g.color,fontSize:16}}>{g.name}</div>
                      <div style={{fontSize:11,color:"rgba(255,255,255,0.35)"}}>
                        {d.toLocaleDateString()} {d.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}
                      </div>
                    </div>
                  </div>
                  <button onClick={async()=>{const u=sessions.filter(x=>x.id!==s.id);setSessions(u);await saveData("gn_sessions",u);}} style={{
                    background:"rgba(232,68,90,0.15)",border:"1px solid rgba(232,68,90,0.3)",
                    color:"#e8445a",borderRadius:8,padding:"4px 10px",cursor:"pointer",
                    fontFamily:"'Boogaloo',cursive",fontSize:12,
                  }}>Remove</button>
                </div>
                <div style={{display:"flex",flexWrap:"wrap",gap:6,marginTop:10}}>
                  {s.results.map(r=>{
                    const p=players.find(pl=>pl.id===r.playerId);
                    if(!p) return null;
                    return (
                      <span key={r.playerId} style={{
                        background:`${p.color}22`,borderRadius:8,padding:"4px 10px",
                        fontFamily:"'Boogaloo',cursive",fontSize:13,color:p.color,
                        border:`1px solid ${p.color}44`,
                      }}>{PLACE_LABELS[r.place]} {p.name} ({PLACE_POINTS[r.place]}pts)</span>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState("leaderboard");
  const [players, setPlayers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [confetti, setConfetti] = useState(false);
  const [displayMode, setDisplayMode] = useState(false);

  useEffect(()=>{
    (async()=>{
      const p=await loadData("gn_players"), s=await loadData("gn_sessions");
      if(p) setPlayers(p); if(s) setSessions(s); setLoaded(true);
    })();
  },[]);

  const handleSessions = useCallback(s=>{
    setSessions(s); setConfetti(true); setTimeout(()=>setConfetti(false),2500);
  },[]);

  if(!loaded) return (
    <div style={{...S.root,display:"flex",alignItems:"center",justifyContent:"center"}}>
      <div style={{fontFamily:"'Boogaloo',cursive",fontSize:22,color:"#f5a623"}}>Loading… 🎮</div>
    </div>
  );

  if(displayMode) return <DisplayBoard players={players} sessions={sessions} onExit={()=>setDisplayMode(false)}/>;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fredoka+One&family=Boogaloo&family=Nunito:wght@400;600;700&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        body{background:#0d0820;}
        @keyframes fall{0%{transform:translateY(0) rotate(0deg);opacity:1}100%{transform:translateY(100vh) rotate(720deg);opacity:0}}
        input::placeholder{color:rgba(255,255,255,0.25);}
        ::-webkit-scrollbar{width:4px;}
        ::-webkit-scrollbar-thumb{background:rgba(245,166,35,0.3);border-radius:4px;}
      `}</style>
      <Confetti active={confetti}/>
      <div style={S.root}>
        {/* Header */}
        <div style={S.header}>
          <div style={S.headerGlow}/>
          <div style={{position:"relative"}}>
            <div style={S.headerTag}>🎂 Birthday Game Night</div>
            <h1 style={S.headerTitle}>GAME NIGHT</h1>
            <h2 style={S.headerSubtitle}>Tournament Tracker</h2>
            <div style={S.headerStats}>
              <span>👥 {players.length} players</span>
              <span style={{color:"rgba(255,255,255,0.2)"}}>·</span>
              <span>🎮 {sessions.length} games logged</span>
            </div>
            {/* Launch Display Board */}
            <button onClick={()=>setDisplayMode(true)} style={{
              marginTop:14,
              background:"linear-gradient(135deg,rgba(155,89,182,0.25),rgba(74,20,140,0.3))",
              border:"1.5px solid rgba(155,89,182,0.45)", borderRadius:14,
              padding:"10px 24px", color:"#c39bd3", cursor:"pointer",
              fontFamily:"'Boogaloo',cursive", fontSize:15, letterSpacing:"0.05em",
              boxShadow:"0 0 24px rgba(155,89,182,0.2)",
              display:"inline-flex", alignItems:"center", gap:10,
            }}>
              <span style={{fontSize:20}}>📺</span>
              Launch Display Board
              <span style={{
                background:"rgba(155,89,182,0.3)", borderRadius:10, padding:"2px 8px",
                fontSize:11, color:"rgba(255,255,255,0.5)",
              }}>iPad · Apple TV</span>
            </button>
          </div>
        </div>

        {/* Nav */}
        <div style={S.nav}>
          <Tab label="🏆 Leaderboard" active={tab==="leaderboard"} onClick={()=>setTab("leaderboard")}/>
          <Tab label="👥 Players" active={tab==="players"} onClick={()=>setTab("players")} badge={players.length}/>
          <Tab label="📝 Log Game" active={tab==="log"} onClick={()=>setTab("log")}/>
          <Tab label="📜 History" active={tab==="history"} onClick={()=>setTab("history")} badge={sessions.length}/>
        </div>

        <div style={S.content}>
          {tab==="leaderboard" && <LeaderboardTab players={players} sessions={sessions}/>}
          {tab==="players" && <PlayersTab players={players} setPlayers={setPlayers}/>}
          {tab==="log" && <LogGameTab players={players} sessions={sessions} setSessions={handleSessions}/>}
          {tab==="history" && <HistoryTab players={players} sessions={sessions} setSessions={setSessions}/>}
        </div>

        {/* Setup tip card */}
        <div style={{
          ...S.card, marginTop:8, padding:"14px 18px",
          display:"flex", alignItems:"flex-start", gap:12,
          background:"rgba(155,89,182,0.06)", border:"1px solid rgba(155,89,182,0.18)",
        }}>
          <span style={{fontSize:20,flexShrink:0}}>📺</span>
          <div>
            <div style={{fontFamily:"'Boogaloo',cursive",fontSize:14,color:"#c39bd3",marginBottom:4}}>Display Board Tips</div>
            <div style={{fontSize:12,color:"rgba(255,255,255,0.38)",lineHeight:1.65}}>
              <b style={{color:"rgba(255,255,255,0.55)"}}>iPad kiosk:</b> Tap "Launch Display Board" → in Safari tap AA → Hide Toolbar for fullscreen mode.<br/>
              <b style={{color:"rgba(255,255,255,0.55)"}}>Apple TV:</b> Open this app's URL in Safari on Apple TV, or AirPlay from the iPad to your TV. Board auto-refreshes every 8 seconds.
            </div>
          </div>
        </div>

        <p style={{textAlign:"center",color:"rgba(255,255,255,0.13)",fontFamily:"'Nunito',sans-serif",fontSize:11,padding:"20px 0 10px"}}>
          Scores saved automatically ✨
        </p>
      </div>
    </>
  );
}

const S = {
  root:{minHeight:"100vh",background:"linear-gradient(160deg,#0d0820 0%,#120d2e 50%,#0a1628 100%)",color:"#fff",fontFamily:"'Nunito',sans-serif",maxWidth:640,margin:"0 auto",padding:"0 16px 40px"},
  header:{textAlign:"center",padding:"32px 0 20px",position:"relative",overflow:"hidden"},
  headerGlow:{position:"absolute",top:"40%",left:"50%",transform:"translate(-50%,-50%)",width:300,height:120,background:"radial-gradient(ellipse,rgba(245,166,35,0.15),transparent 70%)",pointerEvents:"none"},
  headerTag:{display:"inline-block",background:"rgba(245,166,35,0.15)",border:"1px solid rgba(245,166,35,0.3)",borderRadius:20,padding:"4px 14px",fontSize:12,fontWeight:700,color:"#f5a623",letterSpacing:"0.08em",marginBottom:10,textTransform:"uppercase"},
  headerTitle:{fontFamily:"'Fredoka One',cursive",fontSize:52,fontWeight:400,background:"linear-gradient(135deg,#f5a623,#e8445a,#4ecdc4)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent",letterSpacing:"0.04em",lineHeight:1},
  headerSubtitle:{fontFamily:"'Boogaloo',cursive",fontSize:18,color:"rgba(255,255,255,0.5)",fontWeight:400,letterSpacing:"0.2em",textTransform:"uppercase",marginTop:4},
  headerStats:{display:"flex",gap:12,justifyContent:"center",marginTop:12,fontFamily:"'Boogaloo',cursive",fontSize:14,color:"rgba(255,255,255,0.45)"},
  nav:{display:"flex",gap:8,flexWrap:"wrap",padding:"0 0 20px",justifyContent:"center"},
  content:{minHeight:400},
  sectionTitle:{fontFamily:"'Fredoka One',cursive",fontSize:24,marginBottom:16,color:"#fff",fontWeight:400},
  card:{background:"rgba(255,255,255,0.04)",borderRadius:16,border:"1px solid rgba(255,255,255,0.08)",padding:16,marginBottom:14},
  label:{fontFamily:"'Boogaloo',cursive",fontSize:14,color:"rgba(255,255,255,0.5)",textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:10},
  input:{flex:1,background:"rgba(255,255,255,0.07)",border:"1.5px solid rgba(255,255,255,0.12)",borderRadius:12,padding:"12px 16px",color:"#fff",fontSize:15,fontFamily:"'Nunito',sans-serif",outline:"none"},
  btnPrimary:{background:"linear-gradient(135deg,#f5a623,#e8445a)",border:"none",borderRadius:12,padding:"12px 20px",color:"#fff",fontFamily:"'Boogaloo',cursive",fontSize:15,cursor:"pointer",letterSpacing:"0.04em",boxShadow:"0 4px 20px rgba(245,166,35,0.35)"},
  playerChip:{display:"inline-flex",alignItems:"center",gap:8,border:"1.5px solid rgba(255,255,255,0.15)",borderRadius:20,padding:"6px 14px",background:"rgba(255,255,255,0.04)",fontFamily:"'Boogaloo',cursive",fontSize:14,transition:"all 0.15s"},
  removeBtn:{background:"none",border:"none",color:"rgba(255,255,255,0.3)",cursor:"pointer",fontSize:12,padding:"0 0 0 4px",lineHeight:1},
  gameBtn:{display:"flex",flexDirection:"column",alignItems:"center",gap:4,padding:"14px 18px",borderRadius:14,cursor:"pointer",transition:"all 0.2s",minWidth:90},
  emptyCard:{background:"rgba(255,255,255,0.04)",border:"1px dashed rgba(255,255,255,0.12)",borderRadius:16,padding:32,textAlign:"center",color:"rgba(255,255,255,0.35)",fontFamily:"'Boogaloo',cursive",fontSize:16},
  successBanner:{background:"rgba(78,205,196,0.15)",border:"1px solid rgba(78,205,196,0.3)",borderRadius:12,padding:"12px 16px",color:"#4ecdc4",fontFamily:"'Boogaloo',cursive",fontSize:15,marginBottom:16,textAlign:"center"},
};
