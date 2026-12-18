import {useState} from "react";
import {NavLink} from "react-router-dom";
import logo from "../assets/miniLogo.png";
import {NAV_ITEMS} from "./navItems.js";

export const Navbar = ({children}) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    return (
        <div className="navbar-container">
            <div className="mobile-bar">
                <div className="mobile-bar__inner glass">
                    <NavLink to="/" className="mobile-bar__brand">
                        <img src={logo} alt=""/>
                        <span>NHL App</span>
                    </NavLink>
                    <button className="icon-btn" aria-label="Open menu" onClick={() => setIsMenuOpen(true)}>
                        <i className="bi bi-list fs-5"></i>
                    </button>
                </div>
                {isMenuOpen && (
                    <div className="mobile-menu" role="dialog" aria-modal="true">
                        <button className="icon-btn mobile-menu__close" aria-label="Close menu" onClick={() => setIsMenuOpen(false)}>
                            <i className="bi bi-x-lg"></i>
                        </button>
                        <NavLink to="/" end onClick={() => setIsMenuOpen(false)}
                                 className={({isActive}) => isActive ? "mobile-menu__link active" : "mobile-menu__link"}>
                            <i className="bi bi-house"></i> Home
                        </NavLink>
                        {NAV_ITEMS.map(item => (
                            <NavLink key={item.to} to={item.to} onClick={() => setIsMenuOpen(false)}
                                     className={({isActive}) => isActive ? "mobile-menu__link active" : "mobile-menu__link"}>
                                <i className={`bi ${item.icon}`}></i> {item.label}
                            </NavLink>
                        ))}
                    </div>
                )}
            </div>
            <div className="page-content">
                {children}
            </div>
        </div>
    )
}
