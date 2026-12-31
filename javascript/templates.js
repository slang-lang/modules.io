
var Templates = {

    clone: function( template ) {
        var tpl = document.querySelector( "#" + template );

        if ( !tpl ) {
            return new Template( `TEMPLATE '${template}' not found` );
        }

        return new Template( tpl.innerHTML );
    },

    cloneString: function( template ) {
        return new Template( template );
    }

};

class Template {
    constructor( template ) {
        this.template = template;
    }

    // binds plain text; special characters are escaped, so that data can never be interpreted as HTML
    bind( placeholder, value ) {
        return this.bindHTML( placeholder, EscapeHTML( value ) );
    }

    // binds trusted markup, e.g. the output of another template
    bindHTML( placeholder, html ) {
        // using a function prevents "$&" and similar patterns from being evaluated
        this.template = this.template.replaceAll( "{{" + placeholder + "}}", () => html );

        return this;
    }

    clone() {
        return new Template( this.template );
    }

    str() {
        return this.template;
    }
}

