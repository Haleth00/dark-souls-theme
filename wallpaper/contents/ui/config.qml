import QtQuick
import QtQuick.Controls as Controls
import org.kde.kirigami as Kirigami

Kirigami.FormLayout {
    property alias cfg_Animate: animation.checked
    property alias cfg_Scale: sceneScale.value
    property alias cfg_Variant: variant.currentIndex

    Controls.ComboBox {
        id: variant
        Kirigami.FormData.label: i18n("Scene:")
        model: [i18n("Bonfire"), i18n("Banked embers")]
    }

    Controls.CheckBox {
        id: animation
        Kirigami.FormData.label: i18n("Motion:")
        text: i18n("Animate flames and embers")
    }

    Controls.SpinBox {
        id: sceneScale
        Kirigami.FormData.label: i18n("Scene size:")
        from: 55
        to: 125
        stepSize: 5
    }
}
