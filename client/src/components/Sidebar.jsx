import {NavLink} from "react-router-dom";
import logo from "../assets/miniLogo.png";
import {NAV_ITEMS} from "./navItems.js";

const railLinkClass = ({isActive}) => isActive ? "rail-link active" : "rail-link";

const Sidebar = ({children}) => {
    const mainItems = NAV_ITEMS.slice(0, -1);
    const addPlayer = NAV_ITEMS[NAV_ITEMS.length - 1];

    return (
        <div className="app-shell">
            <aside className="side-rail glass" aria-label="Main navigation">
                <NavLink to="/" className="side-rail__logo" title="Home">
                    <img src={logo} alt="NHL App home"/>
                </NavLink>
                <nav className="side-rail__nav">
                    {mainItems.map(item => (
                        <NavLink key={item.to} to={item.to} title={item.title} className={railLinkClass}>
                            <i className={`bi ${item.icon}`}></i>
                            <span>{item.label}</span>
                        </NavLink>
                    ))}
                </nav>
                <div className="side-rail__bottom">
                    <NavLink to={addPlayer.to} title={addPlayer.title} className={railLinkClass}>
                        <i className={`bi ${addPlayer.icon}`}></i>
                        <span>{addPlayer.label}</span>
                    </NavLink>
                </div>
            </aside>
            <main className="app-main">
                {children}
            </main>
        </div>
    )
}

export default Sidebar
